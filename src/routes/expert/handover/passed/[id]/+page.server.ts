import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { NOTE_CLOSED } from '$lib/note-words';
import { openHandover, passedToMe } from '$lib/server/handover-note';

export const csr = false;
/** PR-46 (F357): a note a man passed on to him. Loading opens nothing: only Open does, and it is counted and logged first. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try { return { state: (await passedToMe(me.accountId)).some((n) => n.id === params.id) ? ('ready' as const) : ('none' as const) }; } catch { return { state: 'down' as const }; }
};
export const actions: Actions = {
  default: async ({ locals, params }) => {
    const me = expert(locals);
    try { const r = await openHandover(me.accountId, params.id); return r.ok ? { text: r.text, man: r.man, from: r.from } : fail(r.reason === 'none' ? 404 : 423, { message: NOTE_CLOSED[r.reason] }); } catch { return fail(503, { message: NOTE_CLOSED.try_later }); }
  }
};
