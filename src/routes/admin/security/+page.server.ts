import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { securityOverview, forgetOverview } from '$lib/server/security/console';
import { activeLockdown, startLockdown, unlockVote } from '$lib/server/security/lockdown';

/**
 * S1–S6 — the security console, for admins only (server-side, authz.ts; second factor first). Watchers flag (S1, S2),
 * a person reads the groups (S3) and the plain timeline (S4); fixed rules and two admins act (S5); evidence is exported
 * and verified (S6, ./evidence). Nothing on this page touches the man's help path.
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const [overview, lockdown] = await Promise.all([securityOverview(), activeLockdown()]);
  return { overview, lockdown };
};

export const actions: Actions = {
  lock: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const why = String((await request.formData()).get('reason') ?? '');
    if (!why.trim()) return fail(400, { message: 'Type why you are locking down (logged).' });
    await startLockdown(me, why);
    forgetOverview(); // the timeline must show it at once, not after the 30 s cache
    return { locked: true };
  },
  unlock: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const form = await request.formData();
    const res = await unlockVote(me, String(form.get('lockdownId') ?? ''), String(form.get('reason') ?? ''));
    forgetOverview();
    if (res.ok) return { unlocked: res.ended, votes: res.votes };
    const message = { forbidden: 'Only an admin can unlock.', reason_required: 'Type why you agree to unlock (logged).', not_found: 'That lockdown has already ended.', already_voted: 'You have already agreed. A second, different admin must agree too.' }[res.reason];
    return fail(res.reason === 'not_found' ? 404 : 400, { message });
  }
};
