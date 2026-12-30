import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { awardsDesk, closePeriod, openPeriod, MAX_DAYS } from '$lib/server/course-votes';

/** F55 · the course-awards desk. Admins only, second factor first (authz.ts). It shows how many voted, never who or for what. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { ...(await awardsDesk()), maxDays: MAX_DAYS };
};
const Open = z.object({ days: z.coerce.number().int().min(1).max(MAX_DAYS), courses: z.array(z.string().max(80)).min(2).max(20) });
const DOWN = "MCSA didn't answer, so we can't say if that was saved. Reload the page to see.";
export const actions: Actions = {
  open: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const f = await request.formData();
    const p = Open.safeParse({ days: f.get('days'), courses: f.getAll('courses') });
    if (!p.success) return fail(400, { bad: true, message: `Pick at least two courses, and 1 to ${MAX_DAYS} days. Nothing changed.` });
    try {
      const r = await openPeriod(me.accountId, p.data.days, p.data.courses);
      if (r.ok) return { bad: false, message: 'Voting is open.' };
      return fail(409, { bad: true, message: r.reason === 'already_open' ? 'Voting is already open. Nothing changed.' : 'Pick at least two courses from the list. Nothing changed.' });
    } catch { return fail(503, { bad: true, message: DOWN }); }
  },
  close: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const id = z.uuid().safeParse((await request.formData()).get('id'));
    if (!id.success) return fail(400, { bad: true, message: 'Nothing changed.' });
    try { return (await closePeriod(me.accountId, id.data)) ? { bad: false, message: 'Voting is closed.' } : fail(409, { bad: true, message: 'It had already closed. Nothing changed.' }); }
    catch { return fail(503, { bad: true, message: DOWN }); }
  }
};
