import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { choicesFor, choose, myChoices, type Who } from '$lib/server/staff-choices';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role');

/** MD-02, X-36 (F223). His own only. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), base = { saved: url.searchParams.has('saved'), first: url.searchParams.has('new'), desk: me.role === 'expert' ? '/expert' : me.role === 'moderator' ? '/moderate' : '/admin' };
  try { return { ...base, choices: await myChoices(me.accountId, me.role as Who) }; } catch { return { ...base, choices: null }; }
};
const Form = z.record(z.string().max(60), z.string().max(64));
export const actions: Actions = {
  default: async ({ locals, request, url }) => {
    const me = staff(locals), p = Form.safeParse(Object.fromEntries(await request.formData())), f = p.success ? p.data : {};
    let ok; try { ok = await choose(me.accountId, choicesFor(me.role as Who).map((c) => ({ id: c.id, wording: f[`words_${c.id}`] ?? '', yes: f[c.id] === 'yes' })), me.role as Who); }
    catch { return fail(503, { message: "MCSA didn't answer. Open this page again to see what is saved." }); }
    if (!ok) return fail(409, { message: 'These words changed while your page was open. Read them again. Nothing was saved.' });
    throw redirect(303, url.searchParams.has('new') ? '/staff/comfort' : '/staff/choices?saved');
  }
};
