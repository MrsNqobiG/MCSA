import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

/**
 * S6 (Amendment 01 §4b, approved 10 Nov; L357): evidence and reporting. An admin exports the hash-chained audit
 * entries for a time range, with a typed reason, for a police report. Anyone can verify the file with the plain
 * verifier (tools/verify-evidence.mjs): every entry's hash is recomputed and every link checked. Test (§4b): the
 * export verifies against the chain; a changed or missing entry fails; the s22 breach-notice template is marked
 * UNSIGNED (the lawyer drafts the wording). Written before the implementation. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 evidence SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('S6 evidence export (Tier 1)', () => {
  let ev: typeof import('../../src/lib/server/security/evidence');
  let verify: typeof import('../../tools/verify-evidence.mjs').verifyEvidence;
  let au: pg.Pool;
  const admin = { accountId: randomUUID(), role: 'admin' };
  let from: Date, to: Date;

  beforeAll(async () => {
    ev = await import('../../src/lib/server/security/evidence');
    verify = (await import('../../tools/verify-evidence.mjs')).verifyEvidence;
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    from = new Date(Date.now() - 1000);
    for (let i = 0; i < 6; i++) await au.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', ['system', 'test.evidence', JSON.stringify({ i, note: 'synthetic' })]);
    to = new Date(Date.now() + 1000);
  });
  afterAll(async () => { await au.end(); });

  it('an export of a range verifies against the chain, and the export itself is logged with counts only', async () => {
    const pack = await ev.exportEvidence(admin, { from, to, why: 'synthetic police report drill' });
    expect(pack.format).toBe('mcsa-audit-evidence/v1');
    expect(pack.entries.length).toBeGreaterThanOrEqual(6);
    expect(verify(pack)).toMatchObject({ ok: true, checked: pack.entries.length, brokenAt: null });
    const logged = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'evidence.exported'`, [admin.accountId])).rows;
    expect(logged).toHaveLength(1);
    // CLAUDE.md §2: the "why" is logged on any export (the justification checkpoint), with the count
    expect(logged[0].meta).toMatchObject({ entries: pack.entries.length, reason: 'synthetic police report drill' });
  });

  it('a changed entry, a removed entry or a reordered file fails verification, at the right place', async () => {
    const pack = await ev.exportEvidence(admin, { from, to, why: 'drill' });
    const changed = structuredClone(pack);
    changed.entries[2].meta = '{"changed": true}'; // always a change, whichever entry sits third in a shared database
    expect(verify(changed)).toMatchObject({ ok: false, brokenAt: changed.entries[2].chainSeq });
    const removed = structuredClone(pack);
    removed.entries.splice(3, 1);
    expect(verify(removed).ok).toBe(false);
    const reordered = structuredClone(pack);
    [reordered.entries[1], reordered.entries[2]] = [reordered.entries[2], reordered.entries[1]];
    expect(verify(reordered).ok).toBe(false);
  });

  it('more changes that must fail: only the time, only the event, a hash pair forged mid-file; an empty file never verifies', async () => {
    const pack = await ev.exportEvidence(admin, { from, to, why: 'drill' });
    const at = structuredClone(pack); at.entries[1].at = at.entries[1].at.replace(/\d(?=[^\d]*$)/, (d: string) => String((Number(d) + 1) % 10));
    expect(verify(at)).toMatchObject({ ok: false, brokenAt: at.entries[1].chainSeq });
    const evt = structuredClone(pack); evt.entries[2].eventType = 'test.renamed';
    expect(verify(evt)).toMatchObject({ ok: false, brokenAt: evt.entries[2].chainSeq });
    const { createHash } = await import('node:crypto');
    const pair = structuredClone(pack);
    pair.entries[2].meta = '{"forged": true}';
    pair.entries[2].hash = createHash('sha256').update(Buffer.from(pair.entries[2].prevHash, 'hex')).update(Buffer.from(`${pair.entries[2].actor}|${pair.entries[2].eventType}|${pair.entries[2].meta}|${pair.entries[2].at}`, 'utf8')).digest('hex');
    expect(verify(pair)).toMatchObject({ ok: false, brokenAt: pair.entries[3].chainSeq }); // the next entry's link exposes it
    expect(verify({ ...pack, entries: [] })).toMatchObject({ ok: false, checked: 0 });
  });

  it('known limit, pinned: a whole file invented with self-consistent hashes verifies (it proves no change since chaining, not origin)', async () => {
    const { createHash } = await import('node:crypto');
    let prev = 'ab'.repeat(32);
    const entries = [1, 2, 3].map((i) => {
      const e = { id: String(i), chainSeq: i, at: '2026-11-10 00:00:0' + i + '+00', actor: 'invented', eventType: 'invented', meta: '{}', prevHash: prev, hash: '' };
      e.hash = createHash('sha256').update(Buffer.from(prev, 'hex')).update(Buffer.from(`${e.actor}|${e.eventType}|${e.meta}|${e.at}`, 'utf8')).digest('hex');
      prev = e.hash;
      return e;
    });
    expect(verify({ format: 'mcsa-audit-evidence/v1', count: entries.length, entries }).ok).toBe(true); // L365: a stated count is required; an inventor writes one too
  });

  it('the command-line verifier gives the same answer on a file', async () => {
    const pack = await ev.exportEvidence(admin, { from, to, why: 'drill' });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-evidence-')); // L371: a clean checkout has no test-results/ folder
    const f = `${dir}/pack.json`;
    fs.writeFileSync(f, JSON.stringify(pack));
    expect(execFileSync(process.execPath, ['tools/verify-evidence.mjs', f], { encoding: 'utf8' })).toMatch(/^VERIFIED \d+ entries/);
    pack.entries[0].actor = 'someone-else';
    fs.writeFileSync(f, JSON.stringify(pack));
    const broken = spawnSync(process.execPath, ['tools/verify-evidence.mjs', f], { encoding: 'utf8' });
    expect(broken.status).toBe(1);
    expect(broken.stdout).toMatch(/^BROKEN at chain position \d+/);
    fs.writeFileSync(f, '{not json');
    const bad = spawnSync(process.execPath, ['tools/verify-evidence.mjs', f], { encoding: 'utf8' });
    expect(bad.status).toBe(2);
    expect(bad.stdout).toMatch(/^NOT VERIFIED: the file could not be read as JSON/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('a reason is required, the range is bounded, and only an admin may export', async () => {
    await expect(ev.exportEvidence(admin, { from, to, why: '  ' })).rejects.toThrow(/reason/);
    await expect(ev.exportEvidence({ accountId: randomUUID(), role: 'moderator' }, { from, to, why: 'x' })).rejects.toThrow(/admin/);
    await expect(ev.exportEvidence(admin, { from: new Date(0), to: new Date(), why: 'x' })).rejects.toThrow(/range/);
  });

  it('the s22 breach-notice template exists, is marked UNSIGNED, and invents no legal wording', () => {
    const t = fs.readFileSync('docs/legal/s22-breach-notice-template.md', 'utf8');
    expect(t).toContain('⟦LAWYER-UNSIGNED⟧');
    expect(t).toMatch(/lawyer drafts the wording/i);
  });
});
