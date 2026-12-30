import { fail, redirect } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../config/ask-expert.v0.json';
import { askExpert, myQuestions } from '$lib/server/ask-expert';
import { listVerifiedExperts } from '$lib/server/experts';
import { hasConsent } from '$lib/server/identity';
import { limited } from '$lib/server/ratelimit';

/**
 * HP-20 — he writes one question to one professional he picks (operator, 19, 20 and 31 Oct). Everything is decided by the
 * store (src/lib/server/ask-expert.ts): who can be asked, the limits, his yes. This page only carries his words there and
 * hands them back whenever they were not sent. No question is written to a log, and none is kept on the phone.
 */
const TYPES: Record<string, string> = cfg.types;
const Form = z.object({ to: z.string().max(64).catch(''), text: z.string().catch(''), yes: z.string().catch(''), ref: z.uuid().catch('') });

/** who he can ask: verified, one of the four kinds, never himself */
async function askable(me: string) {
  return (await listVerifiedExperts()).filter((p) => Object.hasOwn(TYPES, p.profession) && p.handle.toLowerCase() !== me.toLowerCase())
    .map((p) => ({ handle: p.handle, profession: p.profession, kind: TYPES[p.profession], languages: p.languages }));
}

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const none = { signedIn: Boolean(locals.session), down: false, pros: [] as Awaited<ReturnType<typeof askable>>, openKinds: [] as string[], agreed: false, to: url.searchParams.get('to')?.slice(0, 64) ?? '', ref: randomUUID() as string };
  if (!locals.session) return none;
  try {
    const [pros, mine, agreed] = await Promise.all([askable(locals.session.handle), myQuestions(locals.session.accountId), hasConsent(locals.session.accountId, 'ask_expert')]);
    return { ...none, pros, agreed, openKinds: mine.filter((q) => !q.answeredAt).map((q) => q.type) };
  } catch {
    return { ...none, down: true };
  }
};

const WHY: Record<string, string> = {
  empty: 'Not sent: write your question first.',
  too_long: `Not sent: that is over ${cfg.maxLetters} letters. Make it shorter and send it again.`,
  consent: 'Not sent: tick the box that says yes first. Without your yes, nobody may open your question.',
  not_available: 'Not sent: that professional can\'t be asked now.',
  one_open: 'Not sent: you already have a question waiting with this kind of professional. Wait for that answer, take that question back, or pick another kind.',
  three_open: 'Not sent: you already have 3 questions waiting, the most at once. Wait for an answer or take one back.',
  withdrawn: 'Not sent: you took this question back. To ask it again, open this page again and send it as a new question.'
};

export const actions: Actions = {
  default: async ({ locals, request }) => {
    const { to, text, yes, ref } = Form.parse(Object.fromEntries(await request.formData()));
    // his words always come back when they were not sent, and with the same reference, so sending them again counts once
    const back = { to, text, ref };
    if (!locals.session) return fail(401, { ...back, message: 'Not sent: you are signed out. Sign in, then send it again.' });
    if (!to) return fail(400, { ...back, message: 'Not sent: pick who should answer first.' });
    let id = '';
    try {
      if (await limited(`ask-expert:${locals.session.accountId}`, 12, 60 * 60 * 1000)) return fail(429, { ...back, message: 'Not sent: that was a lot at once. Try again in an hour.' });
      const input = { accountId: locals.session.accountId, expertHandle: to, text, consented: yes === 'on', clientRef: ref || undefined };
      let r = await askExpert(input);
      // two sends of the same form at the same moment (a double tap, a poor line): the second can be told "one waiting"
      // about its own first. The same send again finds the first by its ref (docs/plan/needs-crisis.md, 24 Dec).
      if (!r.ok && r.reason === 'one_open' && ref) r = await askExpert(input);
      if (!r.ok) return fail(400, { ...back, ...(r.reason === 'withdrawn' && { ref: '' }), message: WHY[r.reason] ?? 'Not sent. Please try again.' });
      id = r.id;
    } catch {
      return fail(503, { ...back, message: 'MCSA didn\'t answer, so we can\'t say if it was sent. Your words are still in the box. Send it again: it counts once.' });
    }
    throw redirect(303, `/ask-expert/sent?id=${id}`); // HP-21
  }
};
