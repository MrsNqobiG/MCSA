import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { followUp, fromLastNight } from '$lib/server/follow-up';
import { sweepTimeouts } from '$lib/server/triage';

// plain forms: the app's own code is not loaded here
export const csr = false;

/** PR-17 — requests from before this morning that nobody took. No name and no words. His request was his consent; he can close the conversation. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ id: z.uuid().catch('') });
const NOT = {
  taken: 'Another professional has him now.', gone: 'That request is not waiting any more.',
  held: 'You cannot take this one: it went back to the queue because your reads are held for review. Another professional will take it.'
};

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  expert(locals);
  await sweepTimeouts();
  return { items: await fromLastNight() };
};
export const actions: Actions = {
  followUp: async ({ locals, request }) => {
    const me = expert(locals);
    const { id } = Form.parse(Object.fromEntries(await request.formData()));
    const r = await followUp(id, me.accountId);
    if (r === 'yours') throw redirect(303, `/expert/care/${id}`);
    return fail(409, { message: NOT[r] });
  }
};
