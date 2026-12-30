import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { reasonFor } from '$lib/server/shift-reason';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { readRuling } from '$lib/server/notices';
import { decideWord, uncheckedWords } from '$lib/server/unchecked-words';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;
const MODS = [...MODERATORS] as ('moderator' | 'admin')[];

/** MD-13 (L975). A logged, justified view, as on /moderate: without a reason he goes there to give one. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  const me = requireStaff(locals, MODS, 'moderator role');
  const why = await reasonFor(me.accountId, 'unchecked', url);
  if (!why) throw redirect(303, '/moderate');
  setHeaders({ 'cache-control': 'no-store' });
  const back = `/moderate?why=${encodeURIComponent(why)}`;
  // written down before anything is shown: no record, no page
  try {
    const got = await uncheckedWords(me);
    await auditEvent(me.accountId, 'moderate.unchecked_viewed', { reason: why });
    await recordStaffRead(me, got.items.map((i) => i.author), 'rally_review');
    return { why, back, down: false, more: got.more, withReview: got.withReview, items: got.items.map(({ author: _a, rally: _r, ...i }) => i) };
  } catch { return { why, back, down: true, more: 0, withReview: 0, items: [] }; }
};
const SAY = {
  forbidden: 'You are not a moderator any more, so nothing changed.', own: 'These are your own words, so a different moderator decides. Nothing changed.',
  gone: 'These words are not waiting any more. Someone checked them, or he deleted them. Nothing changed.', changed: 'He changed his words since you opened this page. Read them again below. Nothing changed.',
  review: 'These words are with the review queue. A person there looks after the man first, so nothing can be decided here.',
  sorting: 'These words still have to go through the word list. Open this page again in a minute. Nothing changed.',
  bad_request: 'To remove it, pick a rule. "Another rule" also needs a line to him. Nothing changed.'
};
const Pick = z.object({ id: z.string().uuid(), seen: z.coerce.number().int().min(0).max(10_000), decision: z.enum(['keep', 'remove']), rule: z.string().max(40), toHim: z.string().max(300) });
export const actions: Actions = {
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), f = await request.formData();
    const kept = Object.fromEntries(['id', 'seen', 'decision', 'rule', 'toHim'].map((k) => [k, String(f.get(k) ?? '').slice(0, 400)])), p = Pick.safeParse(kept);
    if (!p.success || (p.data.decision === 'remove' && !readRuling(p.data))) return fail(400, { kept, message: SAY.bad_request });
    let r; try { r = await decideWord(me, p.data.id, p.data.decision, p.data.seen, p.data); } catch { return fail(503, { kept, message: "We can't tell if that was saved. Open this page again to see." }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : r.reason === 'bad_request' ? 400 : 409, { kept, message: SAY[r.reason] });
    return { done: p.data.decision === 'keep' ? 'Kept. "In review" is off his words.' : 'It is removed. He is told why, and he can ask for a second look.' };
  }
};
