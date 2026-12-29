import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { myChoice, waitForHim } from '$lib/server/grootman-handover';
import { limited } from '$lib/server/ratelimit';

/** F441 (GM-45), the man's side: his grootman is away. Wait for him, or ask for somebody else. His own only; no answer is needed. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.session) throw redirect(303, '/signin?next=/grootman/choose');
  setHeaders({ 'cache-control': 'no-store' });
  try { return { down: false, choice: await myChoice(locals.session.accountId) }; } catch { return { down: true, choice: null }; }
};
export const actions: Actions = {
  wait: async ({ locals }) => {
    if (!locals.session) throw redirect(303, '/signin?next=/grootman/choose');
    if (await limited(`groot-choose:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing changed. Try again in an hour.' });
    try { return (await waitForHim(locals.session.accountId)) ? { message: '' } : fail(409, { message: 'This changed while you were looking. Here is how it stands now.' }); }
    catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
  }
};
