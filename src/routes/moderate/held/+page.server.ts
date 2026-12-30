import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { decideHeld, heldPosts } from '$lib/server/post-holds';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;
const MODS = [...MODERATORS] as ('moderator' | 'admin')[];

/** MD-07 (F196). A logged, justified view, as on /moderate: without a reason he goes there to give one. */
export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, MODS, 'moderator role');
  const why = (url.searchParams.get('why') ?? '').trim().slice(0, 200);
  if (!why) throw redirect(303, '/moderate');
  const back = `/moderate?why=${encodeURIComponent(why)}`, none = { why, back, down: true, items: [], more: 0, own: 0 };
  // written down before anything is shown: no record, no page
  try {
    const got = await heldPosts(me);
    await auditEvent(me.accountId, 'moderate.held_viewed', { reason: why });
    await recordStaffRead(me, got.items.map((i) => i.author), 'report_review');
    return { why, back, down: false, items: got.items.map(({ author: _a, postId: _p, ...i }) => i), more: got.more, own: got.own };
  } catch { return none; }
};
const SAY = {
  forbidden: 'You are not a moderator any more, so nothing changed.', own: 'This is your own post, so a different moderator decides. Nothing changed.',
  gone: 'This post is not waiting any more. Someone decided it, or he deleted it. Nothing changed.', changed: 'He changed his words since you opened this page. Read them again below. Nothing changed.',
  bad_request: 'To remove it, pick a rule. "Another rule" also needs a line to him. Nothing changed.'
};
const Pick = z.object({ id: z.string().uuid(), seen: z.string().max(60), decision: z.enum(['approved', 'removed']), rule: z.string().max(40), toHim: z.string().max(300) });
export const actions: Actions = {
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), f = await request.formData();
    const kept = Object.fromEntries(['id', 'seen', 'decision', 'rule', 'toHim'].map((k) => [k, String(f.get(k) ?? '').slice(0, 400)])), p = Pick.safeParse(kept);
    if (!p.success) return fail(400, { kept, message: SAY.bad_request });
    let r; try { r = await decideHeld(me, p.data.id, p.data.decision, p.data.seen, { rule: p.data.rule, toHim: p.data.toHim }); } catch { return fail(503, { kept, message: 'MCSA could not save that. Open this page again to see if it went through.' }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : r.reason === 'bad_request' ? 400 : 409, { kept, message: SAY[r.reason] });
    return { done: p.data.decision === 'approved' ? 'The other men can see it now. He is told.' : 'It is removed. He is told why, and he can ask for a second look.' };
  }
};
