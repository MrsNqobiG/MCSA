import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { myThanks, THANKS_PAGE } from '$lib/server/staff-thanks';

// plain page: the app's own code is not loaded here
export const csr = false;
/** PR-44 (F247). His own only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' }); if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role'), pages = pagesOf(url);
  try { const got = await myThanks(me, THANKS_PAGE * pages + 1), { rows, next } = cut(got.thanks, pages, THANKS_PAGE); return { got: { ...got, thanks: rows }, next }; } catch { return { got: null, next: null }; }
};
