import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import monitorCfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * Tier-1 crisis spine (CLAUDE.md §7): post → lexicon flag → tiering → Tier-1
 * broadcast → first-to-claim → timeout fallback → audit entries hash-verified,
 * against a REAL database. Skips loudly when the DB is not configured — a skip
 * is not a pass and the milestone does not close on it.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
const HAVE_KEY = /^[0-9a-f]{64}$/i.test(process.env.CLINICAL_FIELD_KEY ?? '');

if (!HAVE_DB || !HAVE_KEY) {
  // eslint-disable-next-line no-console
  console.error('TIER-1 SKIPPED: database/key not configured. M1 is NOT closable until these run green.');
}

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
const LEXICON_JS = path.join(SRC, 'lib', 'lexicon.js').replace(/\\/g, '/');

describe.skipIf(!HAVE_DB || !HAVE_KEY)('crisis spine (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let crypto: typeof import('../../src/lib/server/crypto');
  let posts: typeof import('../../src/lib/server/posts');
  let identity: typeof import('../../src/lib/server/identity');
  let clinical: pg.Pool;
  let audit: pg.Pool;
  let owner: pg.Client;

  const signUpWith = async (consents: boolean[]) => {
    const res = await identity.signUp({ handle: 'C_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };

  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    crypto = await import('../../src/lib/server/crypto');
    posts = await import('../../src/lib/server/posts');
    identity = await import('../../src/lib/server/identity');
    await posts.ensureRooms();
    clinical = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => {
      await clinical.end();
      await audit.end();
      await owner.end();
    };
  });

  // L58 (F-001, operator audit plan v3): this test used to call triage.presort — a second, older matcher
  // that no post ever went through. It now drives the ONE pre-sort the posting path uses (lexicon.js via
  // posts.presort), end to end into the human distress queue, and a static guard keeps a second copy out.
  it('the posting pre-sort (lexicon.js) flags distress text and ignores ordinary talk', () => {
    expect(posts.presort("I'm just tired of everything, can't do this").categories).toContain('distress');
    expect(posts.presort('braai on saturday, majita').categories).toEqual([]);
  });

  it('a distress post with crisis-features consent → published, ONE distress review item, help offered', async () => {
    const acct = await signUpWith([true, true, false, false]);
    const res = await posts.createPost({ accountId: acct, roomId: 'father', body: "I'm just tired of everything, can't do this" });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.offeredHelp).toBe(true);
    const items = (await clinical.query('SELECT queue, categories, status FROM clinical.review_items WHERE post_ref = $1', [res.postId])).rows;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ queue: 'distress', status: 'open' });
    expect(items[0].categories).toContain('distress');
  });

  it('the same post WITHOUT crisis-features consent → published, no review item (the consent gate, posts.ts)', async () => {
    // pins today's behaviour; whether it is intended is an open clinician + lawyer question (moderator spec, F-008 note)
    const acct = await signUpWith([true, false, false, false]);
    const res = await posts.createPost({ accountId: acct, roomId: 'father', body: "I'm just tired of everything, can't do this" });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.offeredHelp).toBe(false);
    expect((await clinical.query('SELECT 1 FROM clinical.review_items WHERE post_ref = $1', [res.postId])).rows).toHaveLength(0);
  });

  it('GUARD: exactly one pre-sort — no file in src other than lexicon.js matches against the lexicon categories', () => {
    expect('presort' in triage).toBe(false);
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|js|svelte)$/.test(e.name) && p.replace(/\\/g, '/') !== LEXICON_JS) {
          const src = fs.readFileSync(p, 'utf8');
          if (/categories\.(distress|gbv_\w+)\b|categories\[['"](distress|gbv_)/.test(src)) offenders.push(p);
        }
      }
    };
    walk(SRC);
    expect(offenders).toEqual([]);
  });

  it('field encryption round-trips and never stores plaintext', async () => {
    const secret = 'synthetic distress text — never a real person';
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'composer', text: secret });
    const { rows } = await clinical.query('SELECT content_enc FROM clinical.crisis_tickets WHERE id = $1', [ticketId]);
    const stored: Buffer = rows[0].content_enc;
    expect(stored.toString('utf8')).not.toContain('distress');
    expect(crypto.open('crisis.ticket.content', ticketId, stored), 'sealed to this ticket (key rotation part A)').toBe(secret);
  });

  it('help/not_safe raises Tier 1, broadcasts, and sets a timeout', async () => {
    const res = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(res.tier).toBe(1);
    expect(res.broadcast).toBe(true);
    const { rows } = await clinical.query('SELECT status, timeout_at FROM clinical.crisis_tickets WHERE id = $1', [res.ticketId]);
    expect(rows[0].status).toBe('broadcast');
    expect(rows[0].timeout_at).not.toBeNull();
    const kinds = (await clinical.query('SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id', [res.ticketId])).rows.map((r) => r.kind);
    expect(kinds).toEqual(['created', 'broadcast']);
  });

  it('first-to-claim is atomic: exactly one expert wins', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const [a, b] = await Promise.all([
      triage.claimTicket(ticketId, '00000000-0000-4000-8000-000000000001'),
      triage.claimTicket(ticketId, '00000000-0000-4000-8000-000000000002')
    ]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
  });

  it('unclaimed Tier-1 falls back after timeout', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await clinical.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [ticketId]);
    const swept = await triage.sweepTimeouts();
    expect(swept).toBeGreaterThanOrEqual(1);
    const { rows } = await clinical.query('SELECT status FROM clinical.crisis_tickets WHERE id = $1', [ticketId]);
    expect(rows[0].status).toBe('fallback');
    const kinds = (await clinical.query('SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id', [ticketId])).rows.map((r) => r.kind);
    expect(kinds).toContain('timeout');
    expect(kinds).toContain('fallback');
  });

  it('audit chain verifies, and a tampered row breaks it detectably', async () => {
    const intactBefore = await audit.query('SELECT audit.verify_chain() AS broken');
    expect(intactBefore.rows[0].broken).toBeNull();

    // UPDATE must be refused outright…
    await expect(audit.query(`UPDATE audit.log SET actor = 'tampered' WHERE id = (SELECT max(id) FROM audit.log)`)).rejects.toThrow();

    // …and even a privileged bypass (owner disabling the trigger) is DETECTED.
    // L55: remember the row so the test can restore it — the break is asserted here, and leaving the chain
    // broken made every later chain check depend on test-file order
    const target = (await owner.query('SELECT id, actor FROM audit.log ORDER BY id DESC LIMIT 1')).rows[0];
    await owner.query('ALTER TABLE audit.log DISABLE TRIGGER audit_no_update');
    try {
      await owner.query(`UPDATE audit.log SET actor = 'tampered' WHERE id = $1`, [target.id]);
      const broken = await audit.query('SELECT audit.verify_chain() AS broken');
      expect(broken.rows[0].broken).not.toBeNull();

      // Block M5: the monitor's net-health detector sees the same break — through its own
      // metadata-only credential, learning only THAT the chain is broken, not which row.
      if (process.env.PG_URL_MONITOR) {
        const mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
        try {
          const alerts = await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(), cfg: monitorCfg, only: ['audit_chain_broken'] });
          expect(alerts).toHaveLength(1);
          expect(alerts[0]).toMatchObject({ class: 'net-health', severity: 'page', summary: { chainIntact: false } });
        } finally {
          await mon.end();
        }
      }
      // restore the original value: the chain must verify again — proving the break was that row and only that row
      await owner.query('UPDATE audit.log SET actor = $2 WHERE id = $1', [target.id, target.actor]);
      expect((await audit.query('SELECT audit.verify_chain() AS broken')).rows[0].broken).toBeNull();
    } finally {
      await owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update');
    }
  });
});
