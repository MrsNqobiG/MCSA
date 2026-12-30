import { error, fail } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { getPool } from '$lib/server/db';
import { careHeldBy, threadOpens, postCareMessage, readCareThread, type CareMessage } from '$lib/server/care';
import { canSeal } from '$lib/server/crypto';
import { beforeDecrypt } from '$lib/server/decrypt-guard';
import { handBackHeld } from '$lib/server/triage';
import { log } from '$lib/server/log';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * M21 — the professional's side: only the one holding the live claim, checked again at every step. Nothing is decrypted
 * before he gives a reason, and every read goes through the same guard, hold and lockdown as his other reads (L352).
 */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ why: z.string().catch('').transform((s) => s.trim().slice(0, 200)), text: z.string().catch(''), ref: z.uuid().catch('') });
const fields = async (request: Request) => Form.parse(Object.fromEntries(await request.formData()));
const GONE = 'This request is not yours any more: it went back to the queue, or it was closed.';
const STILL = 'The request is still yours, and nobody else has been alerted. You can still write to him. If you cannot carry on, ask another on-call professional.';

export const load: PageServerLoad = async ({ locals, params }) => {
  const me = expert(locals);
  if (!(await careHeldBy(params.id, me.accountId))) throw error(404, 'There are no messages you can open here. You may no longer hold this request.');
  return { ref: randomUUID() as string, canWrite: canSeal() };
};

/** One read, and whether the request is his when it is over: the page says only what is true at that moment. */
async function read(me: ReturnType<typeof expert>, ticketId: string, why: string): Promise<{ mine: boolean; messages?: CareMessage[]; message?: string }> {
  const held = await careHeldBy(ticketId, me.accountId);
  if (!held) return { mine: false, message: GONE };
  if (!why) return { mine: true, message: 'Give a reason first. It is logged.' };
  const thread = await threadOpens(ticketId);
  const guard = await beforeDecrypt(me, { ticketId, reason: why, claimed: true, thread: true, claimedSince: held.since, opens: thread.opens, replies: thread.replies });
  // L942: he has written, and no word of the thread opens: no read (decrypt-guard.ts). The page says so, that it may be urgent, and what the team wrote to him
  if (!guard.ok && 'lost' in guard) return { mine: true, messages: thread.marked(guard.once) };
  if (!guard.ok) {
    // as on the queue (L368): a held account gives the request back, unless he is already with the man
    const cause = guard.lockdown ? 'You cannot read new messages now: reading is paused for every staff account (a security lockdown). A request claimed during a lockdown can be read only once.'
      : 'You cannot read new messages now: your reads are held for review by an admin.';
    if (!guard.lockdown && (await handBackHeld(ticketId, me.accountId).catch(() => false))) return { mine: false, message: `${cause} This request has gone back to the queue so another professional can reach him.` };
    const mine = (await careHeldBy(ticketId, me.accountId)) !== null;
    return { mine, message: `${cause} ${mine ? STILL : GONE}` };
  }
  const r = await readCareThread({ ticketId, readerId: me.accountId, reason: why });
  await getPool('clinical').query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`, [ticketId, JSON.stringify({ by: me.accountId })]);
  return r.ok ? { mine: true, messages: r.messages } : { mine: false, message: GONE };
}

export const actions: Actions = {
  read: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why } = await fields(request);
    const r = await read(me, params.id, why);
    return r.messages ? { why, ...r } : fail(403, { why, ...r });
  },
  reply: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why, text, ref } = await fields(request);
    const sent = await postCareMessage({ ticketId: params.id, senderId: me.accountId, text, clientRef: ref }).catch(() => { log.error('care_reply_failed', {}); return null; });
    // L942: with no key nothing is written before the words are sealed, so it is certain that it did not go. The page says why, and takes the box away
    if (!sent && !canSeal()) return fail(503, { why, text, ref, mine: true, message: '' });
    if (!sent) return fail(503, { why, text, ref, mine: true, message: 'We cannot say that was sent. Your words are still here: try again. If it keeps failing, do not wait for it: tell an admin.' }); // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
    const r = await read(me, params.id, why);
    if (sent.ok) return { why, ...r, done: 'Sent.' };
    const not = sent.reason === 'closed' ? 'Not sent. He stopped these messages. If he writes again, you can answer.'
      : sent.reason === 'empty' ? 'Write something first.' : sent.reason === 'too_long' ? 'Not sent: over 2000 letters. Send it in two parts.' : 'Not sent.';
    return fail(400, { why, text, ...r, message: r.message ? `${not} ${r.message}` : not });
  }
};
