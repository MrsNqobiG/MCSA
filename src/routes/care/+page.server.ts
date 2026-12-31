import { fail } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { canSeal } from '$lib/server/crypto';
import { log } from '$lib/server/log';
import { closeThread, ownThreads, postCareMessage, readCareThread, type CareMessage } from '$lib/server/care';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * M21 — his side of the care thread. It opens at once with his own "I'm not safe" (his request was his consent, operator
 * 19 Oct). The numbers are on the page whatever happens to the rest: signed out, no thread, or the store down.
 * Nothing here says a person has seen his message (open for the clinician).
 */
// a bad id or ref becomes empty (then it matches no thread); his words are kept as typed, so a refusal can hand them back
const Form = z.object({ id: z.uuid().catch(''), ref: z.uuid().catch(''), text: z.string().catch('') });
const read = async (request: Request) => Form.parse(Object.fromEntries(await request.formData()));

export const load: PageServerLoad = async ({ locals, url }) => {
  const none = { signedIn: Boolean(locals.session), down: false, canWrite: canSeal(), thread: null, messages: [] as CareMessage[], others: [] as { id: string; at: string }[], looked: '' as '' | 'none' | 'new', ref: randomUUID() as string };
  if (!locals.session) return none;
  try {
    const all = await ownThreads(locals.session.accountId);
    const t = all.find((x) => x.id === url.searchParams.get('t')) ?? all[0];
    if (!t) return none;
    const own = await readCareThread({ ticketId: t.id, readerId: locals.session.accountId, reason: 'his own messages' });
    // each button sends how many the team had written on the page he pressed it on; anything else in its place says nothing. In a thread he stopped a new one is still said, and "no reply yet" is not: nobody can write there
    const seen = url.searchParams.get('seen'), looked = own.ok && seen && /^\d+$/.test(seen) ? (own.messages.filter((m) => m.role !== 'member').length > Number(seen) ? 'new' as const : t.closed ? '' as const : 'none' as const) : '';
    return { ...none, looked, down: !own.ok, thread: { id: t.id, at: t.at.toISOString(), closed: t.closed }, messages: own.ok ? own.messages : [],
      others: all.filter((x) => x.id !== t.id).map((x) => ({ id: x.id, at: x.at.toISOString() })) };
  } catch {
    return { ...none, down: true };
  }
};

// L942 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧: his sign-in has ended, or nobody can look it up now. Never "try again" where that can't help
const noOne = (unknown: boolean | undefined, not: string, then: string) => (unknown ? `${not} We can't tell who is signed in now. The fault is on our side.` : `${not} You are signed out. ${then}`);

export const actions: Actions = {
  send: async ({ locals, request }) => {
    const { id, ref, text } = await read(request);
    // his words always come back to him when they were not sent
    if (!locals.session) return fail(401, { text, id, ref, message: 'Not sent: you are signed out. Sign in, then send it again.' });
    try {
      const r = await postCareMessage({ ticketId: id, senderId: locals.session.accountId, text, clientRef: ref });
      if (r.ok) return { done: 'Sent.' };
      return fail(400, { text, id, ref, message: r.reason === 'empty' ? 'Write something first.' : r.reason === 'too_long' ? 'Not sent: that is over 2000 letters. Send it in two parts.' : 'Not sent. Please try again.' });
    } catch {
      log.error('care_message_failed', { count: 1 });
      // L942 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧. The page then opens below the numbers, so the line itself sends him back up to them
      return fail(503, { text, id, ref, message: canSeal() ? "We can't tell if that was sent. The fault is on our side. Please use a number above now. Your words are still here to try again." : '' });
    }
  },
  // the page loads anew and says what it found. What he is writing goes back into his box, with the same number: never stored, never logged
  look: async ({ locals, request }) => {
    const his = await read(request);
    return locals.session ? { looked: true, ...his } : fail(401, { ...his, message: noOne(locals.sessionUnknown, 'We did not look for a reply.', 'Sign in to see your messages.') });
  },
  close: async ({ locals, request }) => {
    const { id, ref, text } = await read(request);
    if (!locals.session) return fail(401, { text, id, ref, message: noOne(locals.sessionUnknown, 'Your messages are not stopped.', 'Sign in, then stop them.') });
    const ok = await closeThread(id, locals.session.accountId).catch(() => false);
    return ok ? { done: '', text, id, ref } : fail(400, { text, id, ref, message: 'That did not work. Please try again.' });
  }
};
