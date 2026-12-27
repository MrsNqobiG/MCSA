import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { UNDO_HOURS, myStepBack, stayAsStaff, stepBackAsStaff, whatIDid } from '$lib/server/staff-step-back';

// plain page: the app's own code is not loaded here
export const csr = false;
const staff = (locals: App.Locals) => requireStaff(locals, ['expert', 'moderator', 'admin'], 'staff role', { learning: true });

/** PR-45, N105, N106 (F190). Staff step back here; somebody who has stepped back has no staff role and reads only his own page. */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) throw error(401, 'Sign in first.');
  const me = locals.session.accountId, base = { hours: UNDO_HOURS, down: false, role: locals.session.role };
  let left; try { left = await myStepBack(me); } catch { return { ...base, down: true, left: null, did: [] }; }
  if (!left?.done || locals.session.role !== 'member') staff(locals);
  try { return { ...base, left: left?.done && locals.session.role !== 'member' ? null : left, did: left?.done && locals.session.role === 'member' ? await whatIDid(me) : [] }; } catch { return { ...base, left, did: [] }; }
};
const DOWN = 'MCSA could not save that. Open this page again to see if it went through.';
export const actions: Actions = {
  leave: async ({ locals }) => {
    const me = staff(locals); let r; try { r = await stepBackAsStaff(me.accountId); } catch { return fail(503, { message: DOWN }); }
    if (r === 'last_admin') return fail(409, { message: 'You are the only admin who stays, so you can\'t step back yet. Nobody else could give a role or stop an account. Give another person the admin role first.' });
    throw redirect(303, '/staff/goodbye');
  },
  stay: async ({ locals }) => {
    const me = staff(locals); let ok; try { ok = await stayAsStaff(me.accountId); } catch { return fail(503, { message: DOWN }); }
    return ok ? { stayed: true, message: 'You stay. Nothing has changed.' } : fail(409, { message: 'It is too late to undo this here. Write to the team if you want to come back.' });
  }
};
