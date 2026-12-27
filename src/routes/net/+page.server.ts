import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import cfg from '../../../config/net.v0.json';
import { answer, mine, netOpen } from '$lib/server/net';

export const csr = false;

/** N15, N16: his Net, who asked him, and the Nets he is in. */
export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  setHeaders({ 'cache-control': 'private, no-store' });
  const me = locals.session?.accountId;
  return { signedIn: Boolean(me), open: netOpen(), max: cfg.max, ...(me ? await mine(me) : { members: [], asks: [], nets: [] }), done: url.searchParams.get('done') };
};
const Form = z.object({ handle: z.string().max(60).catch(''), yes: z.enum(['1', '0']).catch('0') });
export const actions: Actions = {
  answer: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const f = Form.parse(Object.fromEntries(await request.formData()));
    return (await answer(locals.session.accountId, f.handle, f.yes === '1')) ? { said: f.yes === '1' ? "You're in. You can leave at any time." : 'Done. He is not told.' } : fail(409, { message: 'That one is not waiting for an answer any more.' });
  }
};
