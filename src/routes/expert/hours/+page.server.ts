import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { BOOK_TIMES } from '$lib/server/bookings';
import { WEEK, closedTimes, saveHours } from '$lib/server/expert-hours';
import { KEPT_DAYS, inHand } from '$lib/server/case-cap';
import { limited } from '$lib/server/ratelimit';

// plain page: the app's own code is not loaded here
export const csr = false;

/** N45, his week (F340). His own only. Planned on-call hours are /staff/rota. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const base = { week: WEEK, times: BOOK_TIMES, keptDays: KEPT_DAYS };
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try { const [closed, hand] = await Promise.all([closedTimes(me.accountId), inHand(me.accountId)]); return { ...base, hand, down: false, none: closed === null, closed: closed ?? [] }; } catch { return { ...base, hand: null, down: true, none: false, closed: [] }; }
};
const Form = z.array(z.string().max(9)).max(100);
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), p = Form.safeParse((await request.formData()).getAll('open'));
    if (!p.success) return fail(400, { message: 'That did not work. Nothing changed. Try again.', kept: null });
    const kept = p.data;
    if (await limited(`expert-hours:${me.accountId}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was saved. Try again in an hour.', kept });
    try {
      const r = await saveHours(me.accountId, kept, BOOK_TIMES);
      if (!r.ok) return fail(409, { message: 'You can set this once a person has checked you. Nothing was saved.', kept });
      return { saved: true, message: r.open ? 'Saved. New sessions follow this from now on.' : 'Saved. No hour is open, so no man can ask you for a session until you open one.' };
    } catch { return fail(503, { message: 'MCSA could not save that. Your ticks are still here. Try again.', kept }); }
  }
};
