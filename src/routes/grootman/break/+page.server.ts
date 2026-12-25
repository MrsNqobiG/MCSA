import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { breakNow, comeBack, MOST_DAYS, takeBreak } from '$lib/server/grootman-break';
import { myMen } from '$lib/server/grootman';
import { limited } from '$lib/server/ratelimit';
import { dayFromNow } from '$lib/sa-time';

/** GM-34 Take a break (F148). His own only; a man who walks with nobody has nothing to pause. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/break');
  setHeaders({ 'cache-control': 'no-store' });
  const me = locals.session.accountId, [men, away] = await Promise.all([myMen(me), breakNow(me)]);
  return { men: men.length, away, first: dayFromNow(1), last: dayFromNow(MOST_DAYS) };
};

const Start = z.discriminatedUnion('until', [z.object({ until: z.literal('open') }), z.object({ until: z.literal('day'), day: z.iso.date() })]);
const busy = async (locals: App.Locals) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/break');
  return (await limited(`groot-break:${locals.session.accountId}`, 10, 60 * 60 * 1000)) ? null : locals.session.accountId;
};
const LOT = 'That was a lot at once. Nothing changed. Try again in an hour.', DOWN = 'MCSA could not save that. Nothing changed. Try again.';

export const actions: Actions = {
  start: async ({ locals, request }) => {
    const me = await busy(locals), raw = Object.fromEntries(await request.formData()), kept = { bad: true, until: String(raw.until ?? ''), day: String(raw.day ?? '').slice(0, 10) };
    if (!me) return fail(429, { ...kept, message: LOT });
    const p = Start.safeParse(raw);
    if (!p.success) return fail(400, { ...kept, message: kept.until === 'day' ? 'Pick the day you are back.' : 'Pick how long.' });
    try {
      const r = await takeBreak(me, p.data.until === 'day' ? p.data.day : null);
      if (!r.ok) return fail(400, { ...kept, message: r.reason === 'bad_day' ? `Pick a day from tomorrow up to ${MOST_DAYS} days from now.` : "You don't walk with anyone yet, so there is nothing to pause." });
    } catch { return fail(503, { ...kept, message: DOWN }); }
    throw redirect(303, '/grootman');
  },
  back: async ({ locals }) => {
    const me = await busy(locals), none = { bad: true, until: '', day: '' };
    if (!me) return fail(429, { ...none, message: LOT });
    try { await comeBack(me); } catch { return fail(503, { ...none, message: DOWN }); } // not on a break any more: the same place
    throw redirect(303, '/grootman');
  }
};
