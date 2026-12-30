import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { reasonFor } from '$lib/server/shift-reason';
import { requireStaff } from '$lib/server/authz';
import { MODERATORS } from '$lib/server/reports';
import { decideHeld } from '$lib/server/post-holds';
import { findBursts, heldBursts, holdBurst, removeBurst } from '$lib/server/spam-burst';
import { coverFromHeld, NOT_COVERED } from '$lib/server/cover';
import { LEFT_ALONE_HERE } from '$lib/server/leave-distress';
import { recordStaffRead } from '$lib/server/staff-read';
import { auditEvent } from '$lib/server/audit';

// plain page: the app's own code is not loaded here
export const csr = false;
const MODS = [...MODERATORS] as ('moderator' | 'admin')[];

/** MD-27 (F207). A logged, justified view, as on /moderate: without a reason he goes there to give one. */
export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, MODS, 'moderator role');
  const why = await reasonFor(me.accountId, 'burst', url);
  if (!why) throw redirect(303, '/moderate');
  const back = `/moderate?why=${encodeURIComponent(why)}`;
  try { // written down before anything is shown: no record, no page
    const [found, held] = [await findBursts(me), await heldBursts(me)];
    await auditEvent(me.accountId, 'moderate.burst_viewed', { reason: why });
    await recordStaffRead(me, [...new Set([...found, ...held].flatMap((b) => b.posts.map((p) => p.author)))], 'report_review');
    const out = <T extends { author: string }>(p: T) => { const { author: _a, ...rest } = p; return rest; };
    return { why, back, down: false, found: found.map((b) => ({ ...b, posts: b.posts.map(out) })), held: held.map((b) => ({ ...b, posts: b.posts.map(out) })) };
  } catch { return { why, back, down: true, found: [], held: [] }; }
};
const DOWN = 'MCSA could not save that. Open this page again to see if it went through.';
const SAY = {
  ...LEFT_ALONE_HERE,
  forbidden: 'You are not a moderator any more, so nothing changed.', own: 'This is your own post, so a different moderator decides. Nothing changed.',
  gone: 'That is not there any more. Somebody else held or decided it, or it was deleted. Nothing changed.', changed: 'He changed his words since you opened this page. Read them again below. Nothing changed.',
  taken: 'Another moderator is reading this one now. Nothing changed.',
  bad_request: 'To remove them, pick a rule and tick the box. "Another rule" also needs a line to them. Nothing changed.'
};
const Post = z.object({ id: z.string().uuid() }), One = z.object({ holdId: z.string().uuid(), seen: z.string().max(60) });
const Remove = z.object({ burst: z.string().uuid(), sure: z.literal('yes'), rule: z.string().min(1).max(40), toHim: z.string().max(300), posts: z.array(One).min(1).max(1000) });
const posts = (n: number) => (n === 1 ? '1 post' : `${n} posts`);
export const actions: Actions = {
  hold: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), p = Post.safeParse({ id: (await request.formData()).get('id') });
    if (!p.success) return fail(400, { message: SAY.gone });
    let r; try { r = await holdBurst(me, p.data.id); } catch { return fail(503, { message: DOWN }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : 409, { message: SAY[r.reason] });
    return { done: `Held: ${posts(r.held)}. Only the men who wrote them can see them now. Each man is told.${r.care ? ` Left up: ${posts(r.care)}, because the review queue has ${r.care === 1 ? 'it' : 'them'}.` : ''}` };
  },
  /** L978 */
  cover: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), p = Post.safeParse({ id: (await request.formData()).get('holdId') }); if (!p.success) return fail(400, { message: SAY.gone });
    let r; try { r = await coverFromHeld(me, p.data.id); } catch { return fail(503, { message: DOWN }); }
    return r.ok ? { done: 'Covered. Only he sees it now, with the help numbers. Nothing is held against him.' } : fail(r.reason === 'forbidden' ? 403 : r.reason === 'cannot_check' ? 503 : 409, { message: NOT_COVERED[r.reason] });
  },
  release: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), f = await request.formData(), p = One.safeParse({ holdId: f.get('holdId'), seen: f.get('seen') });
    if (!p.success) return fail(400, { message: SAY.gone });
    let r; try { r = await decideHeld(me, p.data.holdId, 'approved', p.data.seen); } catch { return fail(503, { message: DOWN }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : 409, { message: SAY[r.reason] });
    return { done: 'The other men can see it now. He is told.' };
  },
  remove: async ({ locals, request }) => {
    const me = requireStaff(locals, MODS, 'moderator role'), f = await request.formData(), seen = f.getAll('seen').map(String);
    const kept = { burst: String(f.get('burst') ?? ''), rule: String(f.get('rule') ?? ''), toHim: String(f.get('toHim') ?? '').slice(0, 400) };
    const p = Remove.safeParse({ ...kept, sure: f.get('sure'), posts: f.getAll('holdId').map((h, i) => ({ holdId: String(h), seen: seen[i] ?? '' })) });
    if (!p.success) return fail(400, { kept, message: SAY.bad_request });
    let r; try { r = await removeBurst(me, p.data.posts, { rule: p.data.rule, toHim: p.data.toHim }); } catch { return fail(503, { kept, message: 'MCSA stopped part of the way. The ones still below are not removed. Open this page again.' }); }
    if (!r.ok) return fail(r.reason === 'forbidden' ? 403 : 400, { kept, message: SAY[r.reason] });
    return { done: [`Removed: ${posts(r.removed)}. Each man is told why, and can ask for a second look.`, r.changed && `Not removed: ${posts(r.changed)}. The words changed since you read them, so read them again below.`, r.taken && `Not removed: ${posts(r.taken)}. Another moderator is reading ${r.taken === 1 ? 'it' : 'them'} now.`, r.care && `Not removed: ${posts(r.care)}. The review queue has ${r.care === 1 ? 'it' : 'them'}, so a person looks after the man first.`, r.unsure && `Not removed: ${posts(r.unsure)}. MCSA can't see right now if the review queue has ${r.unsure === 1 ? 'it' : 'them'}.`, r.gone && `Already decided or deleted: ${posts(r.gone)}.`].filter(Boolean).join(' ') };
  }
};
