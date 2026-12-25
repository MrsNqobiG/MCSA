import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { questionsFor } from '$lib/server/ask-expert';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-20 — the questions men have put to THIS professional: when each was asked, oldest first. No words and nothing about the man. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  try {
    return { down: false, list: (await questionsFor(me.accountId)).map((q) => ({ id: q.id, askedAt: q.askedAt.toISOString() })) };
  } catch {
    return { down: true, list: [] as { id: string; askedAt: string }[] };
  }
};
