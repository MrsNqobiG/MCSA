import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { myQuestions, withdrawAskConsent } from '$lib/server/ask-expert';
import { hasConsent } from '$lib/server/identity';

/** HP-23 — his questions, and the one place he takes his yes back (s11(2)(b)). The list holds no words: a question opens on its own page. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const done = url.searchParams.get('done');
  const none = { signedIn: Boolean(locals.session), down: false, agreed: false, done: done === 'taken' || done === 'stopped' ? done : '', list: [] as { id: string; expert: string | null; type: string; askedAt: string; answered: boolean }[] };
  if (!locals.session) return none;
  try {
    const [mine, agreed] = await Promise.all([myQuestions(locals.session.accountId), hasConsent(locals.session.accountId, 'ask_expert')]);
    return { ...none, agreed, list: mine.map((q) => ({ id: q.id, expert: q.expert, type: q.type, askedAt: q.askedAt.toISOString(), answered: Boolean(q.answeredAt) })) };
  } catch {
    return { ...none, down: true };
  }
};

export const actions: Actions = {
  /** he takes his yes back: nobody can open his questions any more, and the unanswered ones are taken back */
  stop: async ({ locals }) => {
    if (!locals.session) return fail(401, { message: 'Not done: you are signed out. Sign in, then try again.' });
    try { await withdrawAskConsent(locals.session.accountId); }
    catch { return fail(503, { message: 'We can\'t say if that worked: MCSA didn\'t answer. Open this page again to see.' }); }
    throw redirect(303, '/ask-expert/mine?done=stopped');
  }
};
