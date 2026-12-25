import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { myLoad } from '$lib/server/expert-breaks';
import { comeBack, pause } from '$lib/server/expert-pause';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-43 (F209). His own day only. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals).accountId;
  try { return { day: await myLoad(me) }; } catch { return { day: null }; }
};
const act = (job: (me: string) => Promise<void>) => async ({ locals }: { locals: App.Locals }) => {
  const me = expert(locals).accountId;
  try { await job(me); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  throw redirect(303, '/expert/breaks'); // pressed twice, or already so: the same place
};
export const actions: Actions = { rest: act(pause), back: act(comeBack) };
