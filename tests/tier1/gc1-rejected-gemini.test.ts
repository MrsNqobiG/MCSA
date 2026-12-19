// Corrector B (gemini/crisis-fix-tests, 19 Dec 2026): nothing the Crisis and security triage rejected from Gemini comes
// back — not at its own path, not as another file type on the same route, not under a new name, and nothing links to it.
// Replaces the tester's 23-path list (gc1-help-adversarial.test.ts), which stayed GREEN for 53 of the 77 rejected files
// still in the inbox when each was copied back in (proof in review/corrections-crisis-tests.md).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { rejectedPaths, KEPT_OURS, routeOf, GEMINI_MARKERS, DEAD_LINKS, scannedFiles } from '../rejected-gemini';

const REJECTED = rejectedPaths();

describe('GC2 guard: no rejected Gemini file comes back', () => {
  it('the list is read from review/crisis-triage.md and covers both rejected sections', () => {
    expect(REJECTED).toContain('db/migrations/001_six_store_boundaries.sql');
    expect(REJECTED).toContain('src/routes/api/admin/helplines/+server.ts');
    expect(REJECTED).toContain('src/routes/help/request/+page.svelte');
    expect(REJECTED).toContain('src/routes/help/location/result/+page.svelte');
    expect(REJECTED).toContain('tests/unit/batch-25-part2.test.ts'); // the "…" range is expanded
    for (const k of Object.keys(KEPT_OURS)) expect(REJECTED, `KEPT_OURS ${k} is a rejected path (no stale exemption)`).toContain(k);
  });

  it('no rejected path exists (except the two where OUR file has the same name)', () => {
    const back = REJECTED.filter((p) => !(p in KEPT_OURS) && fs.existsSync(p));
    expect(back, 'rejected Gemini files are back').toEqual([]);
  });

  it('no rejected route exists in ANY form (+page.ts, +page.server.ts, +server.ts, +layout.*)', () => {
    const back: string[] = [];
    for (const p of REJECTED) {
      if (p in KEPT_OURS || !routeOf(p)) continue;
      const dir = path.dirname(p);
      if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir)) if (/^\+(page|server|layout)\b/.test(f)) back.push(path.join(dir, f));
    }
    expect(back, 'a rejected route answers again').toEqual([]);
  });

  it('no file anywhere carries code that only the rejected Gemini files had (a rename is still caught)', () => {
    const hits: string[] = [];
    for (const f of scannedFiles()) {
      const src = fs.readFileSync(f, 'utf8');
      for (const m of GEMINI_MARKERS) if (src.includes(m)) hits.push(`${f}: ${m}`);
    }
    expect(hits).toEqual([]);
  });

  it('no page or module links to a rejected route or to Gemini\'s dead links', () => {
    const targets = [...new Set([...REJECTED.filter((p) => !(p in KEPT_OURS)).map(routeOf).filter((r): r is string => Boolean(r)), ...DEAD_LINKS])];
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`["'\`](?:${targets.map(esc).join('|')})(?=["'\`/?#])`);
    const hits: string[] = [];
    for (const f of scannedFiles().filter((f) => f.startsWith('src' + path.sep))) {
      const src = fs.readFileSync(f, 'utf8');
      const m = src.match(re);
      if (m) hits.push(`${f}: ${m[0]}`);
    }
    expect(hits).toEqual([]);
  });

  it('no migration creates a schema outside the four stores + one (+ monitor), and none touches research/custodian/auth', () => {
    const allowed = new Set(['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor', 'public']);
    for (const f of fs.readdirSync('db/migrations')) {
      const sql = fs.readFileSync(`db/migrations/${f}`, 'utf8');
      for (const m of sql.matchAll(/CREATE\s+SCHEMA\s+(?:IF\s+NOT\s+EXISTS\s+)?"?([a-z_]+)"?/gi)) expect(allowed.has(m[1].toLowerCase()), `${f}: schema ${m[1]}`).toBe(true);
      expect(sql, f).not.toMatch(/\b(research|custodian)\./i);
      expect(sql, f).not.toMatch(/\bauth\.(sessions|step_up_[a-z]+)\b/i);
    }
  });

  it('/api/checkin still goes through the consent-gated storeCheckin (Gemini batch 23 dropped the gate)', () => {
    const src = fs.readFileSync('src/routes/api/checkin/+server.ts', 'utf8');
    expect(src).toMatch(/\bstoreCheckin\s*\(/);
    expect(src).toMatch(/from '\$lib\/server\/checkin'/);
  });
});
