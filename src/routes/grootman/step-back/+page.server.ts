import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { myMen } from '$lib/server/grootman';
import { stepBack, stepIn, steppingBack, UNDO_HOURS, wasGrootman } from '$lib/server/grootman-step-back';
import { whatHeDid } from '$lib/server/grootman-rules';
import { limited } from '$lib/server/ratelimit';

/** GM-35 Step back (F151). His own only. One tap, an undo window, no reason. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/step-back');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [men, back, walked] = await Promise.all([myMen(me), steppingBack(me), wasGrootman(me)]);
  if (back?.ended) throw redirect(303, '/grootman'); // a person ended it (F162): that page says so
  const did = back?.done ? await whatHeDid(me).catch(() => null) : null; // without it the goodbye still stands
  return { men: men.length, back, walked, hours: UNDO_HOURS, did };
};

const act = (job: (me: string) => Promise<boolean>) => async ({ locals }: { locals: App.Locals }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/step-back');
  if (await limited(`groot-back:${locals.session.accountId}`, 10, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
  try { await job(locals.session.accountId); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  throw redirect(303, '/grootman'); // pressed twice, or already so: the same place
};
export const actions: Actions = { go: act(stepBack), undo: act(stepIn) };
