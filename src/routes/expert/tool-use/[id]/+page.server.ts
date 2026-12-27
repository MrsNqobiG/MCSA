import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { NOTE_CLOSED } from '$lib/note-words';
import { recordStaffRead } from '$lib/server/staff-read';
import { TOOL_SHARE, openShare, shareDoor } from '$lib/server/tool-share';

export const csr = false;
/** PR-52 (F364): one man's count. Loading opens nothing: only Open does, and it is counted and logged first. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { say: TOOL_SHARE.proLines, chartFrom: TOOL_SHARE.chartFrom };
  try { const s = await shareDoor(me.accountId, params.id); if (!s) return { ...base, state: 'none' as const, handle: '', at: null }; await recordStaffRead(me, [s.man], 'booking'); return { ...base, state: 'ready' as const, handle: s.handle, at: s.at }; } catch { return { ...base, state: 'down' as const, handle: '', at: null }; }
};
export const actions: Actions = {
  default: async ({ locals, params }) => {
    const me = expert(locals);
    try { const r = await openShare(me.accountId, params.id); return r.ok ? { count: r.count, handle: r.handle, at: r.at } : fail(r.reason === 'none' ? 404 : 423, { message: NOTE_CLOSED[r.reason] }); } catch { return fail(503, { message: NOTE_CLOSED.try_later }); }
  }
};
