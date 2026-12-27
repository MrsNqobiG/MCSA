import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { fundWaiting } from '$lib/server/brothers-fund';
import { sessionsWaiting } from '$lib/server/booking-followups';
import { contactWaiting } from '$lib/server/contact';
import { goodbyes } from '$lib/server/goodbye';
import { getPool } from '$lib/server/db';
import { clinicalLead } from '$lib/server/clinical-lead';
import { devicesOf } from '$lib/server/staff-push';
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
  // F269: a count only. Nobody can reach these men; /admin/unreachable lists the requests (F283)
  const keptOpen = (await getPool('clinical').query(`SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE owner_gone_at IS NOT NULL AND status <> 'closed'`)).rows[0].n as number;
  const monitor = await decryptMonitor();

  const l = await clinicalLead(); // F302: the handle for the admins only, so a wrong account is seen; never the id
  return {
    lead: l.state === 'ok' ? { state: l.state, handle: l.handle, phone: await devicesOf(l.id).then((d) => d.some((x) => !x.gone)).catch(() => false) } : { state: l.state },
    pendingExperts,
    keptOpen,
    fundWaiting: await fundWaiting(),
    contactWaiting: await contactWaiting(),
    goodbyes: (await goodbyes()).length,
    sessionsWaiting: await sessionsWaiting(),
    readsToday: monitor.today.reduce((n, r) => n + r.reads, 0),
    holds: monitor.held.length
  };
};
