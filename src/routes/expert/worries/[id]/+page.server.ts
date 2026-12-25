import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { askHim, closeWorry, myClaimedWorries, openWorry, putBackWorry } from '$lib/server/worried';
import cfg from '../../../../../config/worried.v0.json';

// plain forms: the app's own code is not loaded here
export const csr = false;

/**
 * PR-11, PR-12 — one worry, for the professional who holds it. Who it is about and the words open only after a reason, logged first
 * (openWorry). He never learns who sent it. The man's own list of who looked at his information is not told: it would tell him.
 */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ why: z.string().catch('').transform((s) => s.trim().slice(0, 200)), reason: z.string().catch('') });
const fields = async (request: Request) => Form.parse(Object.fromEntries(await request.formData()));
const gone = () => error(404, 'You do not hold this worry. Your claim may have ended, or it was closed.');
const NOT_READ = {
  reason_required: 'Give a reason first. It is logged.',
  held: 'You cannot read this now: your reads are held for review by an admin. Put it back, so another professional can take it.',
  lockdown: 'You cannot read this now: a security lockdown is on, and only a worry claimed before it began can be read.',
  paused: 'You cannot read this now: reading is paused for every staff account. Try again soon, or put it back.',
  try_later: 'You cannot read this now: the read could not be checked or logged. Try again soon, or put it back.'
};
const NOT_ASKED = {
  off: 'Not asked. This is switched off until a clinician and a lawyer have signed it.',
  unread: 'Not asked. Read what came in first.',
  already_asked: 'Not asked again. He is asked only once.',
  too_soon: 'Not asked. He was asked a short while ago about something else.',
  gone: 'Not asked. His account is closing.'
};

export const load: PageServerLoad = async ({ locals, params }) => {
  const me = expert(locals);
  const w = (await myClaimedWorries(me.accountId)).find((x) => x.id === params.id);
  if (!w) throw gone();
  return { ...w, askOn: cfg.askOn, question: cfg.ask.question };
};

export const actions: Actions = {
  read: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why } = await fields(request);
    const r = await openWorry({ id: params.id, expertId: me.accountId, reason: why });
    if (r.ok) return { about: r.about, reports: r.reports, why };
    if (r.reason === 'not_yours') throw gone();
    return fail(r.reason === 'reason_required' ? 400 : 403, { message: NOT_READ[r.reason], why });
  },
  ask: async ({ locals, params }) => {
    const me = expert(locals);
    const r = await askHim({ id: params.id, expertId: me.accountId });
    if (r.ok) throw redirect(303, `/expert/worries/${params.id}`);
    if (r.reason === 'not_yours') throw gone();
    return fail(409, { message: NOT_ASKED[r.reason] });
  },
  close: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { reason } = await fields(request);
    const r = await closeWorry({ id: params.id, expertId: me.accountId, reason });
    if (r.ok) throw redirect(303, '/expert/worries?done=closed');
    if (r.reason === 'not_yours') throw gone();
    return r.reason === 'unread' ? fail(409, { message: 'Not closed. There is something here you have not read. Read it first.', reason })
      : fail(400, { message: r.reason === 'too_long' ? 'Not closed. That reason is over 1000 letters.' : 'Not closed. Write why nothing more is needed.', reason });
  },
  putBack: async ({ locals, params }) => {
    const me = expert(locals);
    if (!(await putBackWorry(params.id, me.accountId))) throw gone();
    throw redirect(303, '/expert/worries?done=back');
  }
};
