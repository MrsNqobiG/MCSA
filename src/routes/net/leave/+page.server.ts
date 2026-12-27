import { error, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { leave, remove } from '$lib/server/net';

export const csr = false;
const name = z.string().max(60).catch('');

/** HP-18: asked first, then done in silence. Works while the Net is closed too: leaving is never held up. */
export const load: PageServerLoad = ({ locals, url }) => {
  const other = name.parse(url.searchParams.get('with')), of = name.parse(url.searchParams.get('of'));
  if (!locals.session) throw redirect(303, '/signin');
  if (!other && !of) throw redirect(303, '/net');
  return { handle: other || of, his: !other };
};
export const actions: Actions = {
  default: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const f = z.object({ handle: name, his: z.enum(['1', '0']).catch('0') }).parse(Object.fromEntries(await request.formData()));
    await (f.his === '1' ? leave : remove)(locals.session.accountId, f.handle); // gone already is the same to him: it is gone
    throw redirect(303, '/net?done=ended');
  }
};
