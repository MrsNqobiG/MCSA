import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { canTake, closeTicket, deskTicket, giveBack, offerHandover, withdrawHandover } from '$lib/server/desk';
import cfg from '../../../../../../config/crisis-desk.v0.json';

// plain forms: the app's own code is not loaded here
export const csr = false;

/** PR-18 — hand a request over, or close it. He keeps it until another professional accepts. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ to: z.uuid().catch(''), note: z.string().catch(''), outcome: z.string().catch('') });
const fields = async (request: Request) => Form.parse(Object.fromEntries(await request.formData()));
const gone = () => error(404, 'You do not hold this request any more. It went back to the queue, another professional has it, or it was closed.');
const NOTE = { note_required: 'Write a note first.', too_long: `That note is over ${cfg.maxLetters} letters.` };
const NOT_OFFERED = { ...NOTE, cannot_take: 'Pick a professional who is on call now.', already_offered: 'You already asked someone. Take that back first.' };
const NOT_CLOSED = {
  ...NOTE, off: 'Closing is switched off.', no_outcome: 'Pick what happened.',
  no_contact: 'No contact with him is recorded. Reach him first, or hand him over.',
  unanswered: 'His last message has no answer yet. Answer him first.'
};

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = expert(locals);
  const t = await deskTicket(params.id, me.accountId);
  if (!t) throw gone();
  return { id: t.id, offered: t.offered, others: await canTake(t.id, me.accountId), closeOn: cfg.closeOn, outcomes: cfg.outcomes, maxLetters: cfg.maxLetters };
};

export const actions: Actions = {
  handOver: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { to, note } = await fields(request);
    const r = await offerHandover({ id: params.id, expertId: me.accountId, to, note });
    if (r.ok) throw redirect(303, `/expert/ticket/${params.id}/end`);
    if (r.reason === 'not_yours') throw gone();
    return fail(400, { which: 'handOver', message: `Not sent. ${NOT_OFFERED[r.reason]}`, note, to });
  },
  takeBack: async ({ locals, params }) => {
    const me = expert(locals);
    await withdrawHandover(params.id, me.accountId);
    throw redirect(303, `/expert/ticket/${params.id}/end`); // if the other said yes first, that page says it is not his any more
  },
  giveBack: async ({ locals, params }) => {
    const me = expert(locals);
    if (!(await giveBack(params.id, me.accountId))) throw gone();
    throw redirect(303, '/expert?done=back');
  },
  close: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { outcome, note } = await fields(request);
    const r = await closeTicket({ id: params.id, expertId: me.accountId, outcome, note });
    if (r.ok) throw redirect(303, '/expert?done=closed');
    if (r.reason === 'not_yours') throw gone();
    return fail(400, { which: 'close', message: `Not closed. ${NOT_CLOSED[r.reason]}`, note, outcome });
  }
};
