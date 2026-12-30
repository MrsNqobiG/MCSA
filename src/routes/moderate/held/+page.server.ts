import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { reasonFor } from '$lib/server/shift-reason';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { decideHeld, heldPosts } from '$lib/server/post-holds';
import { giveBack, take } from '$lib/server/moderation-holds';
import { coverFromHeld, NOT_COVERED } from '$lib/server/cover';
import { LEFT_ALONE_HERE } from '$lib/server/leave-distress';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;
const MODS = [...MODERATORS] as ('moderator' | 'admin')[];

/** MD-07 (F196). A logged, justified view, as on /moderate: without a reason he goes there to give one. */
export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, MODS, 'moderator role');
  const why = await reasonFor(me.accountId, 'held', url);
  if (!why) throw redirect(303, '/moderate');
  const back = `/moderate?why=${encodeURIComponent(why)}`, none = { why, back, down: true, items: [], more: 0, own: 0, taken: [] };
  // written down before anything is shown: no record, no page
  try {
    const got = await heldPosts(me);
    await auditEvent(me.accountId, 'moderate.held_viewed', { reason: why });
    await recordStaffRead(me, got.items.map((i) => i.author), 'report_review');
    return { why, back, down: false, items: got.items.map(({ author: _a, postId: _p, ...i }) => i), more: got.more, own: got.own, taken: got.taken };
  } catch { return none; }
};
const SAY = {
  ...LEFT_ALONE_HERE,
  forbidden: 'You are not a moderator any more, so nothing changed.', own: 'This is your own post, so a different moderator decides. Nothing changed.',
  gone: 'This post is not waiting any more. Someone decided it, or he deleted it. Nothing changed.', changed: 'He changed his words since you opened this page. Read them again below. Nothing changed.',
  taken: 'Another moderator is reading this one now. Nothing changed.',
  bad_request: 'To remove it, pick a rule. "Another rule" also needs a line to him. Nothing changed.'
};
const COVERED = 'Covered. Only he sees it now, with the help numbers. Nothing is held against him, and the review queue looks after him.';
const Id = z.object({ id: z.string().uuid() });
const Pick = z.object({ id: z.string().uuid(), seen: z.string().max(60), decision: z.enum(['approved', 'removed']), rule: z.string().max(40), toHim: z.string().max(300) });
export const actions: Actions = {
  /** L839: he has it while he reads; the others see no words and can't decide it */
  take: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), p = Id.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(409, { message: SAY.gone });
    let r; try { r = await take(me, 'post', p.data.id); } catch { return fail(503, { message: 'MCSA could not save that. Press it again in a moment.' }); }
    return !r ? fail(409, { message: SAY.gone }) : r.mine ? { took: p.data.id } : fail(409, { message: SAY.taken });
  },
  giveBack: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), p = Id.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(409, { message: SAY.gone });
    try { await giveBack(me.accountId, 'post', p.data.id); } catch { return fail(503, { message: 'MCSA could not save that. It goes back by itself when the time runs out.' }); }
    return { done: 'You gave it back. Another moderator can take it.' };
  },
  /** L978: with the review queue, so no rule lands on him: only he sees it, and the care goes on */
  cover: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), p = Id.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(409, { message: SAY.gone });
    let r; try { r = await coverFromHeld(me, p.data.id); } catch { return fail(503, { message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    return r.ok ? { done: COVERED } : fail(r.reason === 'forbidden' ? 403 : r.reason === 'cannot_check' ? 503 : 409, { message: NOT_COVERED[r.reason] });
  },
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), f = await request.formData();
    const kept = Object.fromEntries(['id', 'seen', 'decision', 'rule', 'toHim'].map((k) => [k, String(f.get(k) ?? '').slice(0, 400)])), p = Pick.safeParse(kept);
    if (!p.success) return fail(400, { kept, message: SAY.bad_request });
    let r; try { r = await decideHeld(me, p.data.id, p.data.decision, p.data.seen, { rule: p.data.rule, toHim: p.data.toHim }); } catch { return fail(503, { kept, message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : r.reason === 'bad_request' ? 400 : 409, { kept, message: SAY[r.reason] });
    return { done: p.data.decision === 'approved' ? 'The other men can see it now. He is told.' : 'It is removed. He is told why, and he can ask for a second look.' };
  }
};
