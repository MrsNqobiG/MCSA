import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { deskTicket, readHandoverNote } from '$lib/server/desk';
import { recordProgress, returnedFor, sweepTimeouts, RETURNED_LINE } from '$lib/server/triage';

// plain forms: the app's own code is not loaded here
export const csr = false;

/** N43, PR-09 — one request, for the professional who holds it. Routing facts only; the note that came with it opens after a logged reason. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ why: z.string().catch('').transform((s) => s.trim().slice(0, 200)), kind: z.enum(['contact', 'still_with_him']).catch('still_with_him') });
const fields = async (request: Request) => Form.parse(Object.fromEntries(await request.formData()));
/** why he cannot open it: his claim ran out (ST5's words, never "failed"), or it is not his */
async function gone(id: string, me: string) {
  const back = (await returnedFor(me)).some((r) => r.ticketId === id);
  return error(404, back ? RETURNED_LINE : 'You do not hold this request. Another professional may have it, or it was closed.');
}

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = expert(locals);
  await sweepTimeouts();
  const t = await deskTicket(params.id, me.accountId);
  if (!t) throw await gone(params.id, me.accountId);
  return { t, now: Date.now() };
};

export const actions: Actions = {
  progress: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { kind } = await fields(request);
    const r = await recordProgress(params.id, me.accountId, kind);
    if (!r.ok) throw await gone(params.id, me.accountId);
    return { done: kind === 'contact' ? 'Recorded: first contact made. The request stays yours.' : 'Recorded: still with him. The request stays yours.' };
  },
  note: async ({ locals, params, request }) => {
    const me = expert(locals);
    const { why } = await fields(request);
    const r = await readHandoverNote({ id: params.id, expertId: me.accountId, reason: why });
    if (r.ok) return { note: r.text };
    if (r.reason === 'not_yours') throw await gone(params.id, me.accountId);
    return fail(r.reason === 'reason_required' ? 400 : 403, { message: r.reason === 'reason_required' ? 'Give a reason first. It is logged.'
      : 'You cannot read this now: your reads are held for review, or reading is paused for staff. The request is still yours.' });
  }
};
