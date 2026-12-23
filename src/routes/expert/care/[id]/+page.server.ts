import { error, fail } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { getPool } from '$lib/server/db';
import { careHeldBy, postCareMessage, readCareThread } from '$lib/server/care';
import { beforeDecrypt } from '$lib/server/decrypt-guard';
import { handBackHeld } from '$lib/server/triage';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * M21 — the professional's side: only the one holding the live claim, checked again at every step. Nothing is decrypted
 * before he gives a reason, and every read goes through the same guard, hold and lockdown as his other reads (L352).
 */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ why: z.string().catch('').transform((s) => s.trim().slice(0, 200)), text: z.string().catch(''), ref: z.uuid().catch('') });
const fields = async (request: Request) => Form.parse(Object.fromEntries(await request.formData()));
const GONE = 'This request is not yours any more: it went back to the queue, or it was closed. Your message was not sent.';

export const load: PageServerLoad = async ({ locals, params }) => {
  const me = expert(locals);
  if (!(await careHeldBy(params.id, me.accountId))) throw error(404, 'There are no messages you can open here. You may no longer hold this request.');
  return { ref: randomUUID() as string };
};

async function read(me: ReturnType<typeof expert>, ticketId: string, why: string) {
  if (!why) return { ok: false as const, message: 'Give a reason first. It is logged.' };
  if (!(await careHeldBy(ticketId, me.accountId))) return { ok: false as const, message: GONE };
  const guard = await beforeDecrypt(me, { ticketId, reason: why, claimed: true });
  if (!guard.ok) {
    // as on the queue (L368): a held account gives the request back, so the man is never left waiting on it
    if (!guard.lockdown) await handBackHeld(ticketId, me.accountId).catch(() => false);
    return { ok: false as const, message: guard.lockdown ? 'Reading is paused for every staff account: a security lockdown. You have already read this request once during it.' : 'Your reads are held for review by an admin. This request has gone back to the queue so another professional can reach him.' };
  }
  await getPool('clinical').query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`, [ticketId, JSON.stringify({ by: me.accountId })]);
  const r = await readCareThread({ ticketId, readerId: me.accountId, reason: why });
  return r.ok ? { ok: true as const, messages: r.messages } : { ok: false as const, message: GONE };
}

export const actions: Actions = {
  read: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why } = await fields(request);
    const r = await read(me, params.id, why);
    return r.ok ? { why, messages: r.messages } : fail(403, { message: r.message });
  },
  reply: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why, text, ref } = await fields(request);
    const sent = await postCareMessage({ ticketId: params.id, senderId: me.accountId, text, clientRef: ref });
    const r = await read(me, params.id, why);
    const messages = r.ok ? r.messages : undefined;
    if (sent.ok) return { why, messages, done: 'Sent. The claim stays yours.', ...(r.ok ? {} : { message: r.message }) };
    const message = sent.reason === 'closed' ? 'Not sent. He stopped these messages. If he writes again, you can answer.'
      : sent.reason === 'empty' ? 'Write something first.' : sent.reason === 'too_long' ? 'Not sent: over 2000 letters. Send it in two parts.' : GONE;
    return fail(400, { why, text, messages, message });
  }
};
