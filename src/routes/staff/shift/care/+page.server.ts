import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { back, care, clearAnswers, HOW, rest, say, type How } from '$lib/server/shift-care';

// plain page: the app's own code is not loaded here
export const csr = false;

/** N58 (L974). His own only: no colleague and no admin has a page for it. */
const mod = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role').accountId;
const HERE = '/staff/shift/care', LOST = 'MCSA could not save that. Try again.';
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = mod(locals);
  return { care: await care(me).catch(() => null), said: url.searchParams.has('said'), cleared: url.searchParams.has('cleared') };
};
export const actions: Actions = {
  rest: async ({ locals }) => {
    const me = mod(locals); let ok; try { ok = await rest(me); } catch { return fail(503, { message: LOST }); }
    if (!ok) return fail(409, { message: 'You are not on shift, so there is no break to start. Rest as long as you like.' });
    throw redirect(303, HERE);
  },
  back: async ({ locals }) => { const me = mod(locals); try { await back(me); } catch { return fail(503, { message: LOST }); } throw redirect(303, HERE); },
  say: async ({ locals, request }) => {
    const me = mod(locals), how = String((await request.formData()).get('how') ?? '');
    if (!(HOW as readonly string[]).includes(how)) return fail(400, { message: 'Pick one first, or leave it. Nothing was saved.' });
    let ok; try { ok = await say(me, how as How); } catch { return fail(503, { message: LOST }); }
    if (!ok) return fail(409, { message: 'You had no shift in the last day, so there is nothing to save it with.' });
    throw redirect(303, `${HERE}?said`);
  },
  clear: async ({ locals }) => { const me = mod(locals); try { await clearAnswers(me); } catch { return fail(503, { message: LOST }); } throw redirect(303, `${HERE}?cleared`); }
};
