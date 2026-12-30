import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { NOTE_CLOSED } from '$lib/note-words';
import { copyDoor, openCopy } from '$lib/server/journal-share';
import { recordStaffRead } from '$lib/server/staff-read';

export const csr = false;
/** PR-49 (F361): what one man sent him. Loading opens nothing: only Open does, and it is counted and logged first. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try { const c = await copyDoor(me.accountId, params.id); if (!c) return { state: 'none' as const, handle: '', at: null, entries: 0 }; await recordStaffRead(me, [c.man], 'booking'); return { state: 'ready' as const, handle: c.handle, at: c.at, entries: c.entries }; } catch { return { state: 'down' as const, handle: '', at: null, entries: 0 }; }
};
export const actions: Actions = {
  default: async ({ locals, params }) => {
    const me = expert(locals);
    try { const r = await openCopy(me.accountId, params.id); return r.ok ? { sent: r.sent, handle: r.handle } : fail(r.reason === 'none' ? 404 : 423, { message: NOTE_CLOSED[r.reason] }); } catch { return fail(503, { message: NOTE_CLOSED.try_later }); }
  }
};
