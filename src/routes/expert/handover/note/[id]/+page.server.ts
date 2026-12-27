import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { HINT, MOST, toWrite, writeHandover } from '$lib/server/handover-note';
import { recordStaffRead } from '$lib/server/staff-read';

export const csr = false;
/** PR-46 (F357): one note for the colleague he named, about one session he called off. `id` is the booking. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const WHY: Record<string, string> = {
  none: 'You can\'t write this note now. Nothing was sent. Your words are still below.', no_yes: 'He has taken back his yes to notes. Nothing was sent. Your words are still below: keep them in your own practice records.',
  empty: 'Write something first. Nothing was sent.', too_long: 'That is too long. Nothing was sent. Your words are still below.', written: 'You already sent him a note about this session, and it can\'t be changed. These words were not sent.'
};
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), base = { hint: HINT, most: MOST }; let s;
  try { s = (await toWrite(me.accountId)).find((x) => x.booking === params.id); if (s) await recordStaffRead(me, [s.manId], 'booking'); } catch { return { ...base, down: true, man: '', colleague: '', state: 'none' as const }; }
  if (!s) throw error(404, 'There is no session here that you handed over in the last 30 days.');
  return { ...base, down: false, man: s.man, colleague: s.colleague, state: s.state };
};
export const actions: Actions = {
  default: async ({ locals, params, request }) => {
    const me = expert(locals), words = String((await request.formData()).get('words') ?? ''); let r;
    try { r = await writeHandover(me.accountId, params.id, words); } catch { return fail(503, { words, message: 'MCSA didn\'t answer, so we can\'t say if it was sent. Your words are still below. Send them again: they count once.' }); }
    return r.ok ? { ok: true } : fail(r.reason === 'written' ? 409 : 400, { words, message: WHY[r.reason] });
  }
};
