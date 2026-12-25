import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { goodbyes, removeGoodbye } from '$lib/server/goodbye';

/** F34 (N104): what men who left said we could do better. No name, no handle, the month only. Admins only. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { answers: await goodbyes() };
};

export const actions: Actions = {
  remove: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'That did not work. Nothing changed.' });
    return { message: (await removeGoodbye(me.accountId, p.data.id)) ? 'Removed for good.' : 'It was removed already.' };
  }
};
