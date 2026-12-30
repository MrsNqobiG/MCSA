import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { myQuestions, withdrawQuestion } from '$lib/server/ask-expert';

/** HP-22 — his own question and its one answer. Only his: myQuestions reads by his account, so another man's id shows nothing. */
export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const none = { signedIn: Boolean(locals.session), down: false, q: null as { id: string; expert: string | null; type: string; askedAt: string; answeredAt: string | null; question: string; answer: string | null } | null };
  if (!locals.session) return none;
  try {
    const q = (await myQuestions(locals.session.accountId)).find((x) => x.id === params.id);
    return { ...none, q: q ? { ...q, askedAt: q.askedAt.toISOString(), answeredAt: q.answeredAt?.toISOString() ?? null } : null };
  } catch {
    return { ...none, down: true };
  }
};

export const actions: Actions = {
  /** he takes back a question that has no answer yet: its words are removed */
  takeBack: async ({ locals, params }) => {
    if (!locals.session) return fail(401, { message: 'Not done: you are signed out. Sign in, then try again.' });
    let ok = false;
    try { ok = await withdrawQuestion(locals.session.accountId, params.id); }
    catch { return fail(503, { message: 'Not done: MCSA didn\'t answer. Your question is still waiting. Try again.' }); }
    if (!ok) return fail(400, { message: 'Not taken back: it has an answer already, or it is no longer here.' });
    throw redirect(303, '/ask-expert/mine?done=taken');
  }
};
