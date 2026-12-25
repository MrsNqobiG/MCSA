import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { STEPS } from './steps';

export const csr = false;

/** PR-19 — a practice shift. It has no way to reach the queue, a man or any log: links from one made-up page to the next. */
export const load: PageServerLoad = async ({ locals, url }) => {
  requireStaff(locals, ['expert'], 'verified expert role');
  const at = Math.max(0, STEPS.findIndex((s) => s.id === url.searchParams.get('step')));
  return { step: STEPS[at], at: at + 1, of: STEPS.length };
};
