import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { DAYS, REASON, decideAsk, oneAsk } from '$lib/server/edit-asks';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, [...MODERATORS] as ('moderator' | 'admin')[], 'moderator role');
const whyOf = (url: URL) => (url.searchParams.get('why') ?? '').trim().slice(0, 200);

/** MD-16 (F227). Written down before anything is shown: no record, no page. */
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), why = whyOf(url); if (!why) throw redirect(303, '/moderate');
  const base = { why, most: REASON, days: DAYS };
  try {
    const got = await oneAsk(me, params.id); if (!got) return { ...base, down: false, ask: null };
    const { author, ...ask } = got;
    if (ask.mine) return { ...base, down: false, ask: { ...ask, reason: '', before: [] } }; // his own post: he does not decide it, and does not read why
    await auditEvent(me.accountId, 'moderate.edits_opened', { askId: ask.id, reason: why }); await recordStaffRead(me, [author], 'edit_history');
    return { ...base, down: false, ask };
  } catch { return { ...base, down: true, ask: null }; }
};
const Decide = z.object({ send: z.enum(['yes', 'no']), note: z.string().trim().min(1).max(REASON), seen: z.coerce.number().int().min(0).max(10_000) });
const NO = {
  forbidden: 'You are not a moderator any more. Nothing was sent.', bad_request: 'Write why first. Nothing was sent.', gone: 'This was answered already, or the post is gone. Nothing was sent.',
  own: 'This is your own post, so a different moderator decides. Nothing was sent.', changed: 'He changed his post again while you were reading. Read it again below. Nothing was sent.'
};
export const actions: Actions = {
  default: async ({ locals, params, url, request }) => {
    const me = staff(locals), f = await request.formData(), note = String(f.get('note') ?? '').slice(0, 400), p = Decide.safeParse({ send: f.get('send'), note, seen: f.get('seen') });
    if (!p.success) return fail(400, { note, message: NO.bad_request });
    let r; try { r = await decideAsk(me, params.id, p.data.send === 'yes', p.data.note, p.data.seen); } catch { return fail(503, { note, message: 'MCSA could not save that. Open this page again to see if it was answered.' }); }
    if (r !== 'ok') return fail(r === 'forbidden' ? 403 : r === 'bad_request' ? 400 : 409, { note, message: NO[r] });
    throw redirect(303, `/moderate/edits?why=${encodeURIComponent(whyOf(url) || 'answering')}&did=${p.data.send === 'yes' ? 'sent' : 'refused'}`);
  }
};
