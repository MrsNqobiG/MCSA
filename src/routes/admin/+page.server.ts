import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { fundWaiting } from '$lib/server/brothers-fund';
import { sessionsWaiting } from '$lib/server/booking-followups';
import { contactWaiting } from '$lib/server/contact';
import { menWithoutGrootman } from '$lib/server/grootman-break';
import { menWaiting } from '$lib/server/grootman-match';
import { goodbyes } from '$lib/server/goodbye';
import { breakGlassWaiting } from '$lib/server/break-glass';
import { bansWaiting } from '$lib/server/bans';
import { approvalsWaiting } from '$lib/server/approvals';
import { reportsWaiting } from '$lib/server/transparency';
import { looksWaiting } from '$lib/server/role-removal';
import { statusLine } from '$lib/server/staff-status';
import { getPool } from '$lib/server/db';
import { decryptMonitor } from '$lib/server/decrypt-guard';

/**
 * L432 — Admin home (new). One place for the admin to reach the tools that already work. Counts and states only,
 * never a man's words (the audit/security surfaces' own rule). Server-side authorisation (CLAUDE.md §2): a non-admin
 * never loads it. Real numbers where they are cheap; everything else is an honest link to the tool.
 */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });

  const pendingExperts = Number(
    (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.accounts WHERE expert_status = 'pending'`)).rows[0]?.n ?? 0
  );
  const monitor = await decryptMonitor();

  return {
    pendingExperts, status: await statusLine(),
    approvals: (await approvalsWaiting()) + (await reportsWaiting()), bans: await bansWaiting(), breakGlass: await breakGlassWaiting(),
    looksWaiting: await looksWaiting(),
    fundWaiting: await fundWaiting(),
    contactWaiting: await contactWaiting(),
    menWaiting: await menWaiting(),
    menWithoutGrootman: await menWithoutGrootman(),
    goodbyes: (await goodbyes()).length,
    sessionsWaiting: await sessionsWaiting(),
    readsToday: monitor.today.reduce((n, r) => n + r.reads, 0),
    holds: monitor.held.length
  };
};
