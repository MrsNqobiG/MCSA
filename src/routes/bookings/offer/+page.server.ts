import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { answerOffer, offerFor } from '$lib/server/bookings';
import { limited } from '$lib/server/ratelimit';
import type { Actions, PageServerLoad } from './$types';

/** PR-22, the man's side (L1138): the professional he asked offered another time. Plain forms: works with no scripts. ⟦COPY-UNREVIEWED⟧ */
const clock = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const Id = z.string().uuid();
const Answer = z.object({ id: Id, at: z.iso.datetime(), answer: z.enum(['yes', 'no']) });

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { state: locals.sessionUnknown ? 'error' as const : 'signed_out' as const, offer: null };
  const id = Id.safeParse(url.searchParams.get('id'));
  const o = id.success ? await offerFor(locals.session.accountId, id.data) : null;
  return { state: 'ok' as const, offer: o && { id: o.id, sure: o.status === 'confirmed', who: o.expertHandle, asked: clock.format(o.startsAt), offered: clock.format(o.offerAt), at: o.offerAt.toISOString() } };
};

const NO: Record<string, string> = {
  slot_taken: 'That time has just been taken, or you already have a session then. What you had still stands. You can say no to this one.',
  gone: 'That offer is no longer open. Your bookings show what stands now.'
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: 'You are signed out. Sign in and try again. Nothing has changed.' });
    const parsed = Answer.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Something was missing. Nothing has changed.' });
    if (await limited(`booking-offer:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'Too many tries. Wait a while and try again. Nothing has changed.' });
    const yes = parsed.data.answer === 'yes', r = await answerOffer(locals.session.accountId, parsed.data.id, yes, parsed.data.at);
    return r.ok ? { done: parsed.data.answer } : fail(409, { message: NO[r.reason] });
  }
};
