import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isGrootman } from '$lib/server/grootman-rules';

/** GM-29 (F365). Nothing is paid and no rate exists, so there is no number to load: only if he is a grootman. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/pay');
  setHeaders({ 'cache-control': 'no-store' });
  try { return { his: await isGrootman(locals.session.accountId), down: false }; } catch { return { his: false, down: true }; }
};
