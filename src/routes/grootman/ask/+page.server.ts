import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { grootmanAway } from '$lib/server/grootman-break';
import { myGrootman } from '$lib/server/grootman';
import { answerMatch, askForGrootman, myAsk, takeBackAsk } from '$lib/server/grootman-match';
import { LANGUAGES } from '$lib/server/profile-details';
import { limited } from '$lib/server/ratelimit';

/** A25, "ask for a grootman" and "ask for another" (F149). His own only. No reason is asked. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/ask');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [groot, ask, away] = await Promise.all([myGrootman(me), myAsk(me), grootmanAway(me)]);
  return { away: !!away, groot: groot?.handle ?? null, ask, languages: LANGUAGES, member: locals.session.role === 'member' };
};

const Ask = z.object({ language: z.enum(['', ...LANGUAGES] as [string, ...string[]]) });
const LOT = 'That was a lot at once. Nothing changed. Try again in an hour.', DOWN = 'MCSA could not save that. Nothing changed. Try again.';
/** every button here: signed in, a member, not too often, and an honest line when the save fails */
const act = (job: (me: string, form: FormData) => Promise<string | null>) => async ({ locals, request }: { locals: App.Locals; request: Request }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/ask');
  if (locals.session.role !== 'member') return fail(403, { message: 'Asking for a grootman is for members.' });
  if (await limited(`groot-ask:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: LOT });
  try {
    const said = await job(locals.session.accountId, await request.formData());
    return said ? fail(400, { message: said }) : { message: '' };
  } catch { return fail(503, { message: DOWN }); }
};
const GONE = 'That is no longer open. Here is where it stands now.';
export const actions: Actions = {
  ask: act(async (me, form) => {
    const p = Ask.safeParse({ language: String(form.get('language') ?? '') });
    if (!p.success) return 'Pick a language from the list.';
    await askForGrootman(me, p.data.language || null);
    return null;
  }),
  stop: act(async (me) => ((await takeBackAsk(me)) ? null : GONE)),
  yes: act(async (me) => ((await answerMatch({ member: me }, true)) === 'gone' ? GONE : null)),
  no: act(async (me) => ((await answerMatch({ member: me }, false)) === 'gone' ? GONE : null))
};
