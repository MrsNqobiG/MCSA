import { randomUUID } from 'node:crypto';
import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../../config/grootman-handoff.v0.json';
import { myMen } from '$lib/server/grootman';
import { sendHandoff } from '$lib/server/grootman-handoff';
import { limited } from '$lib/server/ratelimit';

export const csr = false;
const Form = z.object({ man: z.uuid().catch(''), ref: z.uuid().catch('') });
const NOT = {
  off: 'Not sent. This message is switched off until a clinician signs it.', not_his: 'Not sent. You can send this only to a man you walk with.',
  not_sent: 'Not sent. Your messages with him are not open. Use the next step.',
  many: "Not sent. You've sent as many messages as you can this hour. Use the next step."
};

/** GM-25. The numbers and the next steps show even when his men can't be read. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const men = locals.session ? await myMen(locals.session.accountId).catch(() => []) : [];
  return { men: men.map((m) => ({ id: m.mentorshipId, handle: m.handle })), on: cfg.messageOn, message: cfg.message, ref: randomUUID() };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const { man, ref } = Form.parse(Object.fromEntries(await request.formData()));
    if (!man || !ref) return fail(400, { message: 'Not sent. Pick who it is for.' });
    if (await limited(`dm-send:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return fail(429, { message: NOT.many }); // F308: one of the messages he sends (api/dm/[id])
    const r = await sendHandoff(locals.session.accountId, man, ref);
    return r.ok ? { sent: true } : fail(409, { message: NOT[r.reason] });
  }
};
