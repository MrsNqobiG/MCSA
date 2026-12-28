import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { confirmTask, toConfirm } from '$lib/server/grootman-task';
import { stepsToConfirm } from '$lib/server/plan-backers';
import { limited } from '$lib/server/ratelimit';

/** BM-32 (F256): every task his men told him is done, in one place. confirmTask checks again that the man is his. */
const HERE = '/better-man/tasks/confirm';
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false, failed: false, tasks: [], steps: [] };
  try { const [tasks, steps] = await Promise.all([toConfirm(locals.session.accountId), stepsToConfirm(locals.session.accountId)]); return { signedIn: true, failed: false, tasks, steps }; }
  catch { return { signedIn: true, failed: true, tasks: [], steps: [] }; }
};
const Confirm = z.object({ task: z.uuid(), pair: z.uuid() });
export const actions: Actions = {
  confirm: async ({ locals, request }) => {
    if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(HERE)}`);
    const me = locals.session.accountId, p = Confirm.safeParse(Object.fromEntries(await request.formData()));
    if (await limited(`groot-task:${me}`, 30, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
    try { if (p.success && (await confirmTask(me, p.data.pair, p.data.task)).ok) return { done: true }; }
    catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    return fail(409, { message: 'This changed while you were looking. Here is how it stands now.' });
  }
};
