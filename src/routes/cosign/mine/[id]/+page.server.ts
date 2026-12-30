import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { hideGoal, myGoal, showGoal } from '$lib/server/goal-news';
import { limited } from '$lib/server/ratelimit';

/** F440 (GM-22), the man's side: he shows the grootman who co-signed his goal how it is going. His own copy only; anything else is a 404. */
const signIn = (id: string) => redirect(303, `/signin?next=${encodeURIComponent(`/cosign/mine/${id}`)}`);
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.session) throw signIn(params.id);
  setHeaders({ 'cache-control': 'no-store' });
  let goal; try { goal = await myGoal(locals.session.accountId, params.id); } catch { return { goal: null }; }
  if (!goal) throw error(404, 'Nobody has a co-signed copy of this goal now.');
  return { goal };
};

const News = z.object({ days: z.coerce.number().int().min(0).max(100000), stands: z.enum(['going', 'paused', 'reached']), line: z.string().trim().max(300).default('') });
export const actions: Actions = {
  show: async ({ locals, params, request }) => {
    if (!locals.session) throw signIn(params.id);
    const p = News.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: 'Keep your line under 300 characters. Nothing was sent.' });
    if (await limited(`goal-news:${locals.session.accountId}`, 20, 10 * 60 * 1000)) return fail(429, { bad: true, message: 'That was a lot at once. Nothing was sent. Try again in ten minutes.' });
    try { return (await showGoal(locals.session.accountId, params.id, p.data)) ? { bad: false, message: 'Sent. He can see it now.' } : fail(404, { bad: true, message: 'Nobody has a co-signed copy of this goal now. Nothing was sent.' }); }
    catch { return fail(503, { bad: true, message: 'MCSA could not send that. Try again.' }); }
  },
  hide: async ({ locals, params }) => {
    if (!locals.session) throw signIn(params.id);
    try { await hideGoal(locals.session.accountId, params.id); return { bad: false, message: 'Taken back. He only sees what he co-signed.' }; }
    catch { return fail(503, { bad: true, message: 'MCSA could not do that. He still sees it. Try again.' }); }
  }
};
