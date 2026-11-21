import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { securityOverview, forgetOverview } from '$lib/server/security/console';
import { activeLockdown, startLockdown, unlockVote, lockdownReadiness } from '$lib/server/security/lockdown';

/**
 * S1–S6 — the security console, for admins only (server-side, authz.ts; second factor first). Watchers flag (S1, S2),
 * a person reads the groups (S3) and the plain timeline (S4); fixed rules and two admins act (S5); evidence is exported
 * and verified (S6, ./evidence). Nothing on this page touches the man's help path.
 */
// every form is checked at the edge (CLAUDE.md §4; type-ratchet counts handlers without a schema)
const Lock = z.object({ reason: z.string().max(300) });
const Unlock = z.object({ lockdownId: z.string().uuid(), reason: z.string().max(300) });

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const [overview, lockdown, readiness] = await Promise.all([securityOverview(), activeLockdown(), lockdownReadiness()]);
  return { overview, lockdown, readiness };
};

export const actions: Actions = {
  lock: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const parsed = Lock.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success || !parsed.data.reason.trim()) return fail(400, { message: 'Type why you are locking down (logged).' });
    await startLockdown(me, parsed.data.reason);
    forgetOverview(); // the timeline must show it at once, not after the 30 s cache
    return { locked: true };
  },
  unlock: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const parsed = Unlock.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { message: 'Type why you agree to unlock (logged).' });
    const res = await unlockVote(me, parsed.data.lockdownId, parsed.data.reason);
    forgetOverview();
    if (res.ok) return { unlocked: res.ended, votes: res.votes };
    const message = { forbidden: 'Only an admin can unlock.', reason_required: 'Type why you agree to unlock (logged).', not_found: 'That lockdown has already ended.', already_voted: 'You have already agreed. A second, different admin must agree too.' }[res.reason];
    return fail(res.reason === 'not_found' ? 404 : 400, { message });
  }
};
