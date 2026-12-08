#!/usr/bin/env node
/**
 * tier1-skips — L925b/L924c (gates): a Tier-1 suite that skips (no database, no build) prints one
 * `TIER-1 <name> SKIPPED: …` line, and vitest still reports success. "Not closable on a skip" was advisory until this.
 *   node scripts/audit/tier1-skips.mjs           static: every tests/tier1 file that can skip prints the marker
 *   node scripts/audit/tier1-skips.mjs <log>     CI: the vitest log of a run holds no marker (nothing skipped)
 * It sees what the marker reports: a skip with no marker is caught by the static mode, not by the log mode.
 */
import fs from 'node:fs';
import path from 'node:path';

const log = process.argv[2];
if (log) {
  const hits = fs.readFileSync(log, 'utf8').split('\n').filter((l) => /TIER-1\b.{0,60}\bSKIPPED\b/.test(l));
  if (hits.length) {
    console.log(`FAIL tier1-skips — ${hits.length} Tier-1 suite(s) skipped in this run (not closable on a skip):`);
    for (const h of [...new Set(hits)]) console.log(`  ${h.trim()}`);
    process.exit(1);
  }
  console.log('PASS tier1-skips — no Tier-1 suite skipped in this run');
} else {
  const dir = 'tests/tier1';
  const silent = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).filter((f) => {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    return /\.skipIf\(|\bdescribe\.skip\b|\bit\.skipIf\(/.test(s) && !/TIER-1\b.{0,60}\bSKIPPED\b/.test(s);
  });
  if (silent.length) {
    console.log(`FAIL tier1-skips — ${silent.length} Tier-1 file(s) can skip without printing "TIER-1 <name> SKIPPED:" (CI would not see it):`);
    for (const f of silent) console.log(`  ${dir}/${f}`);
    process.exit(1);
  }
  console.log('PASS tier1-skips — every Tier-1 file that can skip says so');
}
