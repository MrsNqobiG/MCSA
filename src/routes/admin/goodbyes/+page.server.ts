import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { cut, pagesOf } from '$lib/server/http';
import { requireStaff } from '$lib/server/authz';
import { goodbyes, GOODBYES_PAGE, removeGoodbye } from '$lib/server/goodbye';

/** F34 (N104): what men who left said we could do better. No name, no handle, the month only. Admins only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const pages = pagesOf(url), { rows, next } = cut(await goodbyes(GOODBYES_PAGE * pages + 1), pages, GOODBYES_PAGE);
  return { pages, answers: rows, next };
};

export const actions: Actions = {
  remove: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'That did not work. Nothing changed.' });
    return { message: (await removeGoodbye(me.accountId, p.data.id)) ? 'Removed for good.' : 'It was removed already.' };
  }
};
