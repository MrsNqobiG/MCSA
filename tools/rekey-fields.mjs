#!/usr/bin/env node
/**
 * Key rotation, part B: re-seal every stored field value under the active key (src/lib/server/field-reseal.ts, bundled by
 * `npm run build`). Run it with docs/runbooks/field-key-rotation.md open.
 *   node tools/rekey-fields.mjs --by "<role>" --reason "<why>"            counts only
 *   node tools/rekey-fields.mjs --by "<role>" --reason "<why>" --apply    re-seals
 *   --batch N                                                             rows per page (default 200)
 * Counting opens every value too, so both need --by and --reason. Both go into the audit log: never a man's details there.
 * Settings come from the process, exactly as for the server; no .env file is read.
 * Prints numbers, the databases it used (host and name) and the active key id: never a value, a row id, a login or a key.
 * Exit: 0 = nothing is left; 2 = something is left, the last line says what; 1 = refused or failed.
 */
import { parseArgs } from 'node:util';

const end = (code, line) => { (code === 1 ? console.error : console.log)(line); process.exit(code); };
let a;
try {
  a = parseArgs({ options: { by: { type: 'string', default: '' }, reason: { type: 'string', default: '' }, apply: { type: 'boolean' }, batch: { type: 'string', default: '200' } } }).values;
} catch { end(1, 'rekey-fields: unknown argument (use --by, --reason, --apply, --batch N)'); }
const batchSize = Number(a.batch);
if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 10_000) end(1, 'rekey-fields: --batch must be a whole number from 1 to 10000');

const target = [];
for (const store of ['CLINICAL', 'OPERATIONAL', 'AUDIT', 'MONITOR']) {
  try { const u = new URL(process.env[`PG_URL_${store}`] ?? ''); target.push(`${store.toLowerCase()} ${u.hostname}${u.pathname}`); }
  catch { end(1, `rekey-fields: PG_URL_${store} is not set for this process; nothing was done`); }
}
const where = `databases: ${target.join(', ')}; active key id ${process.env.FIELD_ACTIVE_KEY_ID || '1'}`;
const cols = ['current', 'stale', 'resealed', 'kept', 'changedMeanwhile', 'lostForGood', 'unreadable', 'damaged'];
const table = (counts) => [['purpose'.padEnd(24), ...cols.map((c) => c.padStart(17))], ...Object.entries(counts).map(([p, c]) => [p.padEnd(24), ...cols.map((k) => String(c[k]).padStart(17))])].map((r) => r.join('')).join('\n');

const tool = await import('../build/tools/field-reseal.mjs').catch(() => end(1, 'rekey-fields: the bundle is missing; run `npm run build` first'));
const lost = [];
console.log(where);
try {
  const counts = await tool.resealAll({ apply: a.apply === true, reason: a.reason, by: a.by, batchSize, onUnreadable: (purpose, sha) => { lost.push(`  ${purpose} ${sha}`); } });
  console.log(table(counts));
  if (lost.length) console.log(`did not open (column and SHA-256 of the stored bytes):\n${lost.join('\n')}`);
  console.log(`${a.apply ? 'applied' : 'counted only, no field was changed'}; start and end are in the audit log`);
  if (tool.badEntries()) console.log(`${tool.badEntries()} wrong entry or entries in config/field-values-lost.v0.json were left out: a mistyped column, hash or date`);
  const v = tool.verdict(counts, a.apply === true, tool.readsOldFormat());
  console.log(where);
  end(v.code, v.line);
} catch (err) {
  // a code only (ECONNREFUSED, 42501 ...): a message could quote a value. The settings check's own message names settings, never their content
  const why = { NO_MONITOR: 'the monitor store can not be reached, so this run would raise no alert; nothing was read', LOCKDOWN: 'a security lockdown is on, and it stops this tool too; two admins must end it first', REASON_REQUIRED: '--by and --reason are both needed; nothing was read', ALREADY_RUNNING: 'another run is going; nothing was read', OLD_FORMAT_WRITER: 'this server still writes the old form (FIELD_WRITE_FORMAT is not mcs2); nothing was read' }[err?.code] ?? (String(err?.message).startsWith('REFUSING TO START') ? err.message : `failed (${err?.code ?? 'no code'})`);
  if (err?.finished) console.error(`${table(err.counts)}\nthe run finished (${a.apply ? 'values were re-sealed' : 'nothing was changed'}): ${tool.verdict(err.counts, a.apply === true, tool.readsOldFormat()).line}\nits last line may be missing from the audit log: write down this run and its counts yourself`);
  else if (err?.counts) console.error(`${table(err.counts)}\nstopped part way: what was re-sealed stays so, and it is safe to run again`);
  else if (!['REASON_REQUIRED', 'ALREADY_RUNNING', 'OLD_FORMAT_WRITER', 'NO_MONITOR'].includes(err?.code)) console.error('no field value was read or changed');
  end(1, `rekey-fields: ${why}`);
}
