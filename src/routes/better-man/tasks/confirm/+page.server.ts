import type { PageServerLoad } from './$types';
import { askedOfMe } from '$lib/server/plan-backers';

/** BM-32 (L1129): Plans he co-signed whose man says he finished. Each opens where he answers, /cosign/[id]. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false, failed: false, waiting: [] };
  try { return { signedIn: true, failed: false, waiting: (await askedOfMe(locals.session.accountId)).filter((a) => a.done === 'told').map(({ id, handle, title }) => ({ id, handle, title })) }; }
  catch { return { signedIn: true, failed: true, waiting: [] }; }
};
