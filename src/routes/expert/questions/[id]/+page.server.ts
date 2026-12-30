import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { answerQuestion, openQuestion, questionsFor } from '$lib/server/ask-expert';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * PR-21 — the professional he picked opens one question and answers it once. Loading the page opens nothing: the words
 * are decrypted only when he presses Open, and each opening is counted and logged by the store before a word is shown
 * (src/lib/server/ask-expert.ts openQuestion). He types no reason (operator, 31 Oct). Every "no" from the store reads the
 * same for an id that is not his, so an id tells him nothing.
 */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const NOT_YOURS = 'There is no question you can open here. He may have taken it back, or it is not one of yours.';
const WHY: Record<string, string> = {
  not_yours: NOT_YOURS,
  held: 'You cannot open questions now: your reads are held for review by an admin. This question stays waiting.',
  lockdown: 'You cannot open questions now: reading is paused for every staff account (a security lockdown). This question stays waiting.',
  paused: 'You have opened many questions in the last hour, so questions are paused for you for now. Your help requests are not affected. Try again later.',
  try_later: 'The question could not be opened just now. Nothing was shown. Try again in a moment.'
};

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals);
  try {
    const q = (await questionsFor(me.accountId)).find((x) => x.id === params.id);
    return { down: false, askedAt: q ? q.askedAt.toISOString() : null };
  } catch {
    return { down: true, askedAt: null };
  }
};

const Answer = z.object({ text: z.string().catch('') });

export const actions: Actions = {
  open: async ({ locals, params, request }) => {
    const me = expert(locals);
    // F139: an answer he had begun comes along and goes back with the question
    const draft = (await request.formData()).get('text'), kept = typeof draft === 'string' ? { text: draft } : {};
    try {
      const r = await openQuestion({ id: params.id, expertId: me.accountId });
      return r.ok ? { ...kept, question: r.question, answer: r.answer } : fail(r.reason === 'not_yours' ? 404 : 423, { ...kept, message: WHY[r.reason] ?? WHY.try_later });
    } catch {
      return fail(503, { ...kept, message: WHY.try_later });
    }
  },
  answer: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { text } = Answer.parse(Object.fromEntries(await request.formData()));
    try {
      const r = await answerQuestion({ id: params.id, expertId: me.accountId, text });
      if (r.ok) return { sent: true };
      return fail(400, { text, message: r.reason === 'empty' ? 'Not sent: write your answer first.' : r.reason === 'too_long' ? 'Not sent: that is over 2000 letters. Make it shorter.'
        : r.reason === 'answered' ? 'Not sent: this question already has your answer, and an answer can\'t be changed.' : NOT_YOURS });
    } catch {
      return fail(503, { text, message: 'MCSA didn\'t answer, so we can\'t say if it was sent. Your words are still in the box. Send it again: it counts once.' });
    }
  }
};
