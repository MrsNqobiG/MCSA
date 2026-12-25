import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { answerCheckIn, myCheckInAsk } from '$lib/server/worried';
import cfg from '../../../../config/worried.v0.json';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * HP-06 — "Someone from MCSA would like to check in. Open to it?" His answer decides. The numbers are on the page whatever
 * happens to the rest. The page never says that anyone was worried. It ships off (config/worried.v0.json, askOn).
 */
const Form = z.object({ id: z.uuid().catch(''), answer: z.enum(['yes', 'no']).nullable().catch(null) });
const words = { yes: cfg.ask.yes, no: cfg.ask.no, whatYesMeans: cfg.ask.whatYesMeans };

export const load: PageServerLoad = async ({ locals, isDataRequest }) => {
  const none = { signedIn: Boolean(locals.session), down: false, ask: null as { id: string; question: string } | null, words };
  // opening the question marks it seen: a page the phone fetched ahead is not him opening it
  if (!locals.session || isDataRequest) return none;
  try {
    const q = await myCheckInAsk(locals.session.accountId);
    return { ...none, ask: q && { id: q.id, question: q.question } };
  } catch {
    return { ...none, down: true };
  }
};

export const actions: Actions = {
  answer: async ({ locals, request }) => {
    const { id, answer } = Form.parse(Object.fromEntries(await request.formData()));
    if (!locals.session) return fail(401, { message: 'Your answer was not saved: you are signed out. Sign in, then answer again.' });
    if (!answer) return fail(400, { message: 'Choose yes or not now.' });
    const again = () => fail(503, { id, message: 'Your answer was not saved. Please try again.' });
    const r = await answerCheckIn({ accountId: locals.session.accountId, id, answer }).catch(() => null);
    if (!r || (!r.ok && r.reason === 'try_again')) return again();
    if (!r.ok) return fail(410, { message: 'This question is not open any more. You can still use a number on this page, or ask for help yourself.' });
    if (r.answer === 'yes') throw redirect(303, `/care${r.ticketId ? `?t=${r.ticketId}` : ''}#messages`);
    return { said: 'no' as const, id };
  }
};
