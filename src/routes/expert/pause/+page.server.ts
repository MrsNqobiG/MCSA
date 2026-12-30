import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { expertCalendar, onCallState } from '$lib/server/bookings';
import { comeBack, pause, pausedSince } from '$lib/server/expert-pause';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-45, the pause (F166). His own only. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals).accountId;
  try {
    const [since, c, on] = await Promise.all([pausedSince(me), expertCalendar(me, null), onCallState(me)]);
    return { down: false, since, coming: c.upcoming.length, asked: c.requests.length, onCall: !!on?.active }; // counts only: no man is named here
  } catch { return { down: true, since: null, coming: 0, asked: 0, onCall: false }; }
};
const act = (job: (me: string) => Promise<void>) => async ({ locals }: { locals: App.Locals }) => {
  const me = expert(locals).accountId;
  try { await job(me); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  throw redirect(303, '/expert/pause'); // pressed twice, or already so: the same place
};
export const actions: Actions = { pause: act(pause), back: act(comeBack) };
