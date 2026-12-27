import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { fundWaiting } from '$lib/server/brothers-fund';
import { sessionsWaiting } from '$lib/server/booking-followups';
import { contactWaiting } from '$lib/server/contact';
import { goodbyes } from '$lib/server/goodbye';
import { getPool } from '$lib/server/db';
import { decryptMonitor } from '$lib/server/decrypt-guard';
import { stuckView } from '$lib/server/stuck-alerts';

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
    pendingExperts,
    stuck: await stuckView().catch(() => null), // L951: null = could not be read, and the page says so
    fundWaiting: await fundWaiting(),
    contactWaiting: await contactWaiting(),
    goodbyes: (await goodbyes()).length,
    sessionsWaiting: await sessionsWaiting(),
    readsToday: monitor.today.reduce((n, r) => n + r.reads, 0),
    holds: monitor.held.length
  };
};
