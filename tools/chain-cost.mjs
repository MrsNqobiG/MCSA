#!/usr/bin/env node
/**
 * chain-cost.mjs — LF3 (resilience addendum v1.1): measure what audit.verify_chain() costs as the
 * log grows, because the audit_chain_broken detector calls it every 30-second tick and a full walk
 * from row 1 is load that grows without bound.
 *
 * Needs a DISPOSABLE database (name must hold one of these as a word of its own: fault/disposable/test): it inserts synthetic rows.
 * Inserts through the AUDIT role (so the chain trigger and its advisory lock run exactly as in
 * production), then times verify_chain() through the MONITOR credential's wrapper at each size.
 * Sizes: 10k and 100k always; 1M only with CHAIN_COST_ROWS=1000000 (slow). Writes
 * docs/demo/chain-cost.md — labelled CI hardware, never production capacity.
 */
import { isDisposable, notDisposable } from './disposable-database.mjs';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
for (const n of ['OWNER', 'AUDIT', 'MONITOR']) if (!process.env['PG_URL_' + n]) { console.error(`chain-cost: PG_URL_${n} not set`); process.exit(2); }
if (!isDisposable(process.env.PG_URL_OWNER) || notDisposable(process.env).length) { console.error('chain-cost REFUSES: database name must hold one of these as a word of its own: fault/disposable/test'); process.exit(2); }
const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
const audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT, max: 4 });
const mon = new pg.Client({ connectionString: process.env.PG_URL_MONITOR });
await owner.connect(); await mon.connect();

const SIZES = [10_000, 100_000, ...(Number(process.env.CHAIN_COST_ROWS) >= 1_000_000 ? [1_000_000] : [])];
const results = [];
const count = async () => Number((await owner.query('SELECT count(*) FROM audit.log')).rows[0].count);
const insertUpTo = async (target) => {
  const have = await count();
  const t0 = Date.now();
  // one multi-row INSERT per batch; the chain trigger still serialises rows through the advisory lock
  for (let done = have; done < target; ) {
    const n = Math.min(500, target - done);
    const values = [], params = [];
    for (let i = 0; i < n; i++) { params.push('synthetic-load', 'synthetic.event', JSON.stringify({ i: done + i })); values.push(`($${params.length - 2}, $${params.length - 1}, $${params.length})`); }
    await audit.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ${values.join(',')}`, params);
    done += n;
  }
  return { inserted: target - have, insertMs: Date.now() - t0 };
};
const timeVerify = async () => {
  const runs = [];
  for (let i = 0; i < 3; i++) { const t0 = process.hrtime.bigint(); const r = await mon.query('SELECT monitor.audit_chain_broken_at() AS b'); runs.push(Number(process.hrtime.bigint() - t0) / 1e6); if (r.rows[0].b !== null) throw new Error('chain reported broken during measurement'); }
  return runs.sort((a, b) => a - b)[1]; // median of three, ms
};

for (const size of SIZES) {
  const ins = await insertUpTo(size);
  const ms = await timeVerify();
  results.push({ rows: size, verifyMs: Math.round(ms), insertRowsPerSec: ins.inserted ? Math.round(ins.inserted / (ins.insertMs / 1000)) : null });
  console.log(`chain-cost: ${size} rows → verify_chain ${Math.round(ms)} ms (median of 3)${ins.inserted ? `; inserted ${ins.inserted} at ~${Math.round(ins.inserted / (ins.insertMs / 1000))} rows/s under the chain lock` : ''}`);
}
const perRow = results.map((r) => r.verifyMs / r.rows);
const md = `# Audit-chain verifier cost (LF3) — measured on CI hardware

**CI hardware (a shared GitHub Actions runner, PostgreSQL 16 in a container), not production. Production capacity is unknown until hosting exists (§12.2).** Measured by \`node tools/chain-cost.mjs\` on a disposable database, ${new Date().toISOString().slice(0, 10)}; synthetic rows inserted through the audit role so the chain trigger and its advisory lock ran as in production; \`verify_chain()\` timed through the monitor's wrapper, median of 3.

| Rows in \`audit.log\` | \`verify_chain()\` (ms) | per row (µs) | insert rate under the chain lock (rows/s) |
|---|---|---|---|
${results.map((r, i) => `| ${r.rows.toLocaleString('en-ZA')} | ${r.verifyMs} | ${(perRow[i] * 1000).toFixed(1)} | ${r.insertRowsPerSec ?? '—'} |`).join('\n')}
${SIZES.length < 3 ? '\n1M rows not measured in this run (set CHAIN_COST_ROWS=1000000; it is slow on CI).' : ''}

## What it means

The walk is linear in the log: every 30-second tick the \`audit_chain_broken\` detector re-verifies every row from the first. At ${results.at(-1).rows.toLocaleString('en-ZA')} rows that is ${results.at(-1).verifyMs} ms per tick on this hardware; it grows with every audit event the app ever writes and never shrinks. Extrapolation is not measurement — see the proposal in \`docs/proposals/chain-incremental-verify.md\` (CC-DECIDES → APPROVAL, a Tier-1 surface; not built).
`;
fs.mkdirSync(path.join(ROOT, 'docs', 'demo'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'chain-cost.md'), md);
await owner.end(); await audit.end(); await mon.end();
