#!/usr/bin/env node
/**
 * demo-preflight.mjs — L125 (worklist #5, E-119). Run on the demo database before the demo (runbook
 * docs/runbooks/demo-usb-rehearsal.md, step 1). The e2e suite creates and verifies experts through the real
 * screens; on a database that has been tested against, those test experts are listed on A22 next to the seeded
 * ones, and a test account on the on-call roster could receive a demo alert. This refuses that database.
 * Read-only: it reads operational.accounts and operational.on_call through PG_URL_OPERATIONAL and changes nothing.
 * Exit 0 = fit for the demo; exit 1 = reseed (the runbook's fresh-database commands).
 */
const SEED = 'seed-demo';

/** @param {{handle: string, role: string, expert_status: string, source: string, on_call: boolean}[]} rows */
export function assessDemoDb(rows) {
  const problems = [];
  const warnings = [];
  for (const r of rows) {
    if (r.source === SEED) continue;
    if (r.role === 'expert' && r.expert_status === 'verified') problems.push(`verified expert "${r.handle}" was not created by ${SEED}: it would be listed on A22`);
    if (r.on_call) problems.push(`"${r.handle}" is on the on-call roster but was not created by ${SEED}: a demo alert could go to it`);
  }
  if (!rows.some((r) => r.source === SEED && r.role === 'expert' && r.expert_status === 'verified' && r.on_call)) problems.push(`no on-call expert from ${SEED}: nobody could claim a help request in the demo (run tools/seed-demo.mjs)`);
  const other = rows.filter((r) => r.source !== SEED && !(r.role === 'expert' && r.expert_status === 'verified') && !r.on_call).length;
  if (other) warnings.push(`${other} account(s) not created by ${SEED} (test runs?): their posts and handles may show in the feed and rooms`);
  return { ok: problems.length === 0, problems, warnings };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() ?? '');
if (isMain) {
  const url = process.env.PG_URL_OPERATIONAL;
  if (!url) { console.error('FAIL demo-preflight: PG_URL_OPERATIONAL not set'); process.exit(1); }
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const { rows } = await client.query(
      `SELECT a.handle, a.role, a.expert_status, a.source, (o.account_id IS NOT NULL) AS on_call
         FROM operational.accounts a LEFT JOIN operational.on_call o ON o.account_id = a.id
        WHERE a.deletion_requested_at IS NULL`);
    const r = assessDemoDb(rows);
    for (const w of r.warnings) console.log('WARN ' + w);
    if (!r.ok) { console.error('FAIL demo-preflight — reseed before the demo:\n  ' + r.problems.join('\n  ')); process.exit(1); }
    console.log(`PASS demo-preflight — ${rows.length} account(s); A22 and the on-call roster hold ${SEED} accounts only`);
  } finally {
    await client.end();
  }
}
