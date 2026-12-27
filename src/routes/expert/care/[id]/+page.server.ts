import { error, fail } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { leadNamed } from '$lib/server/clinical-lead';
import { requireStaff } from '$lib/server/authz';
import { getPool } from '$lib/server/db';
import { careHeldBy, postCareMessage, readCareThread, type CareMessage } from '$lib/server/care';
import { beforeDecrypt } from '$lib/server/decrypt-guard';
import { morningLine, quiet, sendGentle } from '$lib/server/follow-up';
import follow from '../../../../../config/follow-up.v0.json';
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
const GONE = 'This request is not yours any more: it went back to the queue, or it was closed.';
const STILL = 'The request is still yours, and nobody else has been alerted. You can still write to him. If you cannot carry on, ask another on-call professional.';

export const load: PageServerLoad = async ({ locals, params }) => {
  const me = expert(locals);
  const held = await careHeldBy(params.id, me.accountId);
  if (!held) throw error(404, 'There are no messages you can open here. You may no longer hold this request.');
  return { id: params.id, suggest: await morningLine(params.id, me.accountId), quiet: await quiet(params.id, me.accountId), gentle: follow.gentle, ref: randomUUID() as string, saidYes: held.saidYes, deleted: held.him === null, leadNamed: await leadNamed() };
};

/** One read, and whether the request is his when it is over: the page says only what is true at that moment. */
async function read(me: ReturnType<typeof expert>, ticketId: string, why: string): Promise<{ mine: boolean; handle?: string; messages?: CareMessage[]; message?: string }> {
  const held = await careHeldBy(ticketId, me.accountId);
  if (!held) return { mine: false, message: GONE };
  if (!why) return { mine: true, message: 'Give a reason first. It is logged.' };
  const guard = await beforeDecrypt(me, { ticketId, reason: why, claimed: true, thread: true, claimedSince: held.since });
  if (!guard.ok) {
    // as on the queue (L368): a held account gives the request back, unless he is already with the man
    const cause = guard.lockdown ? 'You cannot read new messages now: reading is paused for every staff account (a security lockdown). A request claimed during a lockdown can be read only once.'
      : 'You cannot read new messages now: your reads are held for review by an admin.';
    if (!guard.lockdown && (await handBackHeld(ticketId, me.accountId).catch(() => false))) return { mine: false, message: `${cause} This request has gone back to the queue so another professional can reach him.` };
    const mine = (await careHeldBy(ticketId, me.accountId)) !== null;
    return { mine, message: `${cause} ${mine ? STILL : GONE}` };
  }
  await getPool('clinical').query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`, [ticketId, JSON.stringify({ by: me.accountId })]);
  const r = await readCareThread({ ticketId, readerId: me.accountId, reason: why });
  // PR-13: his handle, only with a read that was given a reason and logged
  const handle = held.him === null ? undefined : (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE id = $1`, [held.him])).rows[0]?.handle as string | undefined;
  return r.ok ? { mine: true, handle, messages: r.messages } : { mine: false, message: GONE };
}

const DELETED = 'Not sent. He deleted his account, so no message can reach him here.';
const NOT_SENT = {
  off: 'Not sent. This is switched off until the clinical lead sets the time.', offNobody: 'Not sent. This is switched off until the clinical lead sets the time. No clinical lead is named yet.', closed: 'Not sent. He closed this conversation.', he_waits: 'Not sent. He is waiting for your answer.',
  already_sent: 'Not sent again. One gentle message is enough: the conversation stays open.', too_soon: 'Not sent. It is too soon.', not_yours: GONE
};

export const actions: Actions = {
  // PR-16
  gentle: async ({ locals, params }) => {
    const me = expert(locals);
    if ((await careHeldBy(params.id, me.accountId))?.him === null) return fail(409, { mine: true, message: DELETED });
    const r = await sendGentle(params.id, me.accountId);
    return r.ok ? { mine: true, done: 'Sent. The conversation stays open.' } : fail(409, { mine: r.reason !== 'not_yours', message: NOT_SENT[r.reason === 'off' && !(await leadNamed()) ? 'offNobody' : r.reason] });
  },
  read: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why } = await fields(request);
    const r = await read(me, params.id, why);
    return r.messages ? { why, ...r } : fail(403, { why, ...r });
  },
  reply: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why, text, ref } = await fields(request);
    if ((await careHeldBy(params.id, me.accountId))?.him === null) return fail(409, { mine: true, message: DELETED });
    const sent = await postCareMessage({ ticketId: params.id, senderId: me.accountId, text, clientRef: ref });
    const r = await read(me, params.id, why);
    if (sent.ok) return { why, ...r, done: 'Sent.' };
    const not = sent.reason === 'closed' ? 'Not sent. He closed this conversation. If he writes again, you can answer.'
      : sent.reason === 'empty' ? 'Write something first.' : sent.reason === 'too_long' ? 'Not sent: over 2000 letters. Send it in two parts.' : 'Not sent.';
    return fail(400, { why, text, ...r, message: r.message ? `${not} ${r.message}` : not });
  }
};
