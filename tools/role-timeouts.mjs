/**
 * role-timeouts.mjs — L924e: the store roles' server-side timeouts (L925), in one place. tools/provision-db.mjs applies
 * them; tools/migrate.mjs derives its budget ceiling from lock_timeout, so the two can never drift apart.
 */
export const ROLE_TIMEOUTS = { statement_timeout: '10s', idle_in_transaction_session_timeout: '30s', lock_timeout: '5s' };
// L925b (gate): the monitor's chain check (monitor.audit_chain_broken_at → audit.verify_chain) is linear in the audit log,
// about 2 µs a row (docs/submission/HONESTY_REPORT.md), so 10 s would blind it at about 5 million rows. The monitor only
// reads (ACCESS SHARE: it never blocks an audit append or a crisis write), so its role gets 60 s: about 30 million rows.
export const ROLE_OVERRIDES = { mcsa_mon_role: { statement_timeout: '60s' } };
