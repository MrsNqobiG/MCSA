import { describe, it, expect } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/**
 * Block R5 — the roster optimiser is a simulation and must stay INERT: its output is a proposal
 * nothing reads, it opens no database connection, and a run leaves the real on-call roster
 * exactly as it was. Static checks run anywhere; the roster-table check needs the real database.
 */
const ROOT = path.resolve(__dirname, '..', '..');
const TOOL = path.join(ROOT, 'tools', 'roster-sim.mjs');
const run = () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'roster-sim-'));
  execFileSync(process.execPath, [TOOL, '--out', out], { cwd: ROOT, env: { PATH: process.env.PATH ?? '' } }); // no PG_URL_* handed over at all
  return out;
};
const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));

describe('roster simulation is inert (no database)', () => {
  it('the tool imports no database client, reads no credential and names no roster table', () => {
    const src = fs.readFileSync(TOOL, 'utf8');
    const imports = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    expect(imports.sort()).toEqual(['node:crypto', 'node:fs', 'node:path']);
    expect(src).not.toMatch(/process\.env|on_call|fetch\(|node:http|node:net/);
  });

  it('nothing under src/ reads the proposal or the simulation config', () => {
    const hits = walk(path.join(ROOT, 'src')).filter((f) => /roster-proposed|roster-sim/.test(fs.readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('is deterministic, and its output says PROPOSED — not loaded', () => {
    const [a, b] = [run(), run()];
    for (const f of ['roster-optimisation.md', 'roster-proposed.json']) expect(fs.readFileSync(path.join(a, f), 'utf8')).toBe(fs.readFileSync(path.join(b, f), 'utf8'));
    expect(JSON.parse(fs.readFileSync(path.join(a, 'roster-proposed.json'), 'utf8')).status).toBe('PROPOSED — not loaded');
    // the committed report is the one this commit's tool produces — a stale figure is a wrong figure
    expect(fs.readFileSync(path.join(ROOT, 'docs', 'demo', 'roster-optimisation.md'), 'utf8')).toBe(fs.readFileSync(path.join(a, 'roster-optimisation.md'), 'utf8'));
  });
});

if (!process.env.PG_URL_OPERATIONAL) console.error('TIER-1 roster-inert SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!process.env.PG_URL_OPERATIONAL)('roster simulation leaves the real roster alone (Tier 1)', () => {
  it('operational.on_call is identical before and after a run', async () => {
    const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    try {
      const snap = async () => (await op.query('SELECT md5(coalesce(string_agg(t::text, \',\' ORDER BY t::text), \'\')) AS h, count(*)::int AS n FROM operational.on_call t')).rows[0];
      const before = await snap();
      run();
      expect(await snap()).toEqual(before);
    } finally {
      await op.end();
    }
  });
});
