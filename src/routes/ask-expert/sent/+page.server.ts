import type { PageServerLoad } from './$types';
import { myQuestions } from '$lib/server/ask-expert';

/** HP-21 — what the store holds for the question he just sent: nothing is said here that was not saved. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const none = { signedIn: Boolean(locals.session), down: false, q: null as { id: string; expert: string | null; type: string; askedAt: string; answered: boolean } | null };
  if (!locals.session) return none;
  try {
    const q = (await myQuestions(locals.session.accountId)).find((x) => x.id === url.searchParams.get('id'));
    return { ...none, q: q ? { id: q.id, expert: q.expert, type: q.type, askedAt: q.askedAt.toISOString(), answered: Boolean(q.answeredAt) } : null };
  } catch {
    return { ...none, down: true };
  }
};
