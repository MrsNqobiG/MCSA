import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { limited } from '$lib/server/ratelimit';
import { dayIn, HOLD_DAYS, joinWait, leaveWait, mySessions, yearOf } from '$lib/server/session-pools';

export const csr = false;
/** F384 (HP-24, HP-25): the free sessions he has, who pays for them, and the list to wait for one. His alone. */
const DONE: Record<string, string> = { on: 'You are on the list.', off: 'You are off the list.' };
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const f = url.searchParams.get('for'), on = dayIn(f); // ?for=2027: a session he just tried to book falls in that year
  const base = { year: yearOf(on), hold: HOLD_DAYS, done: DONE[url.searchParams.get('done') ?? ''] ?? '', tried: !!f, mine: null };
  if (!locals.session) return { ...base, state: 'signed_out' as const };
  try { return { ...base, state: 'ok' as const, mine: await mySessions(locals.session.accountId, on) }; } catch { return { ...base, state: 'down' as const }; }
};
const OUT = 'You are signed out. Sign in, then try again. Nothing changed.', UNSURE = "MCSA didn't answer, so we can't say if that was saved. Open this page again to see.";
export const actions: Actions = {
  wait: async ({ locals, url }) => {
    if (!locals.session) return fail(401, { message: OUT });
    if (await limited(`session-wait:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
    let on; try { on = await joinWait(locals.session.accountId, dayIn(url.searchParams.get('for'))); } catch { return fail(503, { message: UNSURE }); }
    if (!on) return fail(409, { message: 'You don\'t need the list now. Look below for what is open to you.' });
    throw redirect(303, '/bookings/sessions?done=on');
  },
  leave: async ({ locals }) => {
    if (!locals.session) return fail(401, { message: OUT });
    try { await leaveWait(locals.session.accountId); } catch { return fail(503, { message: UNSURE }); }
    throw redirect(303, '/bookings/sessions?done=off');
  }
};
