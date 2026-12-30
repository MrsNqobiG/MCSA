import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { z } from 'zod';
import { UNDO_HOURS, letterFacts, myStepBack, stayAsStaff, stepBackAsStaff, whatIDid } from '$lib/server/staff-step-back';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role');

/** PR-45, N105, N106 (F190). Staff step back here; somebody who has stepped back has no staff role and reads only his own page. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) throw error(401, 'Sign in first.');
  const me = locals.session.accountId, base = { hours: UNDO_HOURS, down: false, role: locals.session.role };
  let left; try { left = await myStepBack(me); } catch { return { ...base, down: true, left: null, did: [] }; }
  if (!left?.done || locals.session.role !== 'member') staff(locals);
  try { return { ...base, left: left?.done && locals.session.role !== 'member' ? null : left, did: left?.done && locals.session.role === 'member' ? await whatIDid(me) : [] }; } catch { return { ...base, left, did: [] }; }
};
const Name = z.string().transform((s) => s.replace(/\s+/g, ' ').trim()).pipe(z.string().min(2).max(80).regex(/^[\p{L}\p{M}][\p{L}\p{M}.'’ -]*$/u));
const DOWN = 'MCSA could not save that. Open this page again to see if it went through.';
export const actions: Actions = {
  leave: async ({ locals }) => {
    const me = staff(locals); let r; try { r = await stepBackAsStaff(me.accountId); } catch { return fail(503, { message: DOWN }); }
    if (r === 'last_admin') return fail(409, { message: 'You are the only admin who stays, so you can\'t step back yet. Nobody else could give a role or stop an account. Give another person the admin role first.' });
    throw redirect(303, '/staff/goodbye');
  },
  // N105 (F349): a letter with the name he types. The name is on this one page and nowhere else: not saved, not logged
  letter: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const typed = String((await request.formData()).get('name') ?? '').slice(0, 200), name = Name.safeParse(typed);
    if (!name.success) return fail(400, { message: 'Write the name for the letter: letters only, up to 80.', typed });
    let f; try { f = await letterFacts(locals.session.accountId); } catch { return fail(503, { message: 'The letter could not be made. Try again in a moment.', typed }); }
    return f ? { letter: { ...f, name: name.data } } : fail(409, { message: 'The letter is there once you have stepped back.' });
  },
  stay: async ({ locals }) => {
    const me = staff(locals); let ok; try { ok = await stayAsStaff(me.accountId); } catch { return fail(503, { message: DOWN }); }
    return ok ? { stayed: true, message: 'You stay. Nothing has changed.' } : fail(409, { message: 'It is too late to undo this here. Write to the team if you want to come back.' });
  }
};
