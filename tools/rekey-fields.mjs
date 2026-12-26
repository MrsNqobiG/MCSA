#!/usr/bin/env node
/**
 * Key rotation, part B: re-seal every stored field value under the active key (src/lib/server/field-reseal.ts).
 *   node tools/rekey-fields.mjs --check     counts only, writes nothing (run this first)
 *   node tools/rekey-fields.mjs             re-seals; one audit entry, counts only
 *   --batch N                               rows per page (default 200)
 * Reads the same environment as the server (PG_URL_CLINICAL, PG_URL_OPERATIONAL, PG_URL_AUDIT, CLINICAL_FIELD_KEY,
 * FIELD_KEYS, FIELD_ACTIVE_KEY_ID). Prints numbers only: never a value, a row id or an account.
 * Exit: 0 = nothing left to re-seal and nothing unreadable (legacy reading can be turned off, the old key retired);
 *       2 = something left (a check that found stale values, a value changed meanwhile, one the database
 *           never lets change (`kept`, an expert question: it needs its old key), or a value that does not open);
 *       1 = the tool failed.
 * The server's own TypeScript module is loaded through Vite (already a dev dependency), so the tool and the app share one
 * implementation of the field format; nothing is copied.
 */
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const check = args.includes('--check');
const b = args.indexOf('--batch');
const batchSize = b >= 0 ? Number(args[b + 1]) : 200;
if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 10_000) {
  console.error('rekey-fields: --batch must be a whole number from 1 to 10000');
  process.exit(1);
}
const unknown = args.filter((a, i) => a !== '--check' && a !== '--batch' && !(b >= 0 && i === b + 1));
if (unknown.length) {
  console.error('rekey-fields: unknown argument (use --check, --batch N)');
  process.exit(1);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = await createServer({ root, configFile: `${root}vite.config.ts`, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
let code = 1;
try {
  const { resealAll } = await vite.ssrLoadModule('/src/lib/server/field-reseal.ts');
  const counts = await resealAll({ check, batchSize });
  const cols = ['current', 'stale', 'resealed', 'kept', 'changedMeanwhile', 'unreadable'];
  console.log(['purpose'.padEnd(24), ...cols.map((c) => c.padStart(17))].join(''));
  let left = 0;
  for (const [purpose, c] of Object.entries(counts)) {
    console.log([purpose.padEnd(24), ...cols.map((k) => String(c[k]).padStart(17))].join(''));
    left += c.unreadable + c.changedMeanwhile + (check ? c.stale : c.kept);
  }
  console.log(check ? 'check only: nothing was written' : 'run: one audit entry written (counts only)');
  console.log(left === 0 ? 'nothing left: legacy reading can be turned off and an old key retired' : 'something is left: see the counts; run again, and do not retire a key yet');
  code = left === 0 ? 0 : 2;
} catch (err) {
  // the error's code only (ECONNREFUSED, 42501 ...): its message could quote a value
  console.error(`rekey-fields: failed (${err?.code ?? 'no code'}); no field value is ever printed; check the environment and the database`);
} finally {
  const { getPool } = await vite.ssrLoadModule('/src/lib/server/db.ts').catch(() => ({}));
  for (const s of ['clinical', 'operational', 'audit']) {
    try { await getPool?.(s).end(); } catch { /* not configured, or already closed */ }
  }
  await vite.close();
}
process.exit(code);
