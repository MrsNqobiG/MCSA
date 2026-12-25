import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { announceChoice, NEW_DAYS, setAnnounce } from '$lib/server/experts';

// plain page: the app's own code is not loaded here
export const csr = false;
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');

/** N107 (F176). His own only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = expert(locals), base = { days: NEW_DAYS, saved: url.searchParams.has('saved') };
  try { return { ...base, down: false, now: (await announceChoice(me.accountId)) ?? null }; } catch { return { ...base, down: true, now: null }; }
};
const Form = z.object({ announce: z.enum(['yes', 'no']) });
export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = expert(locals), p = Form.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Pick yes or no. Nothing was saved.' });
    let ok; try { ok = await setAnnounce(me.accountId, p.data.announce === 'yes'); } catch { return fail(503, { message: 'MCSA could not save that. Nothing changed. Try again.' }); }
    if (!ok) return fail(409, { message: 'You can choose this once a person has checked you. Nothing was saved.' });
    throw redirect(303, '/expert/welcome?saved');
  }
};
