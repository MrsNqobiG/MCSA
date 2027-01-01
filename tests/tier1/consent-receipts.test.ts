import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * GH1 (harvest of Gemini N34 / ST-19, rebuilt on our store): "My consent receipts". s11: the burden of proof is ours,
 * so a man can see every consent record we hold for him — what it was for, on or off, when, the wording version and
 * the exact words he saw. Read from operational.consent_records + consent_wordings (append-only, migration 0006).
 * Never another man's row, never an account id. Written before src/lib/server/receipts.ts. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 consent-receipts SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('consent receipts (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let receipts: typeof import('../../src/lib/server/receipts');
  let words: typeof import('../../src/lib/server/consent-wording');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'CR_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    words = await import('../../src/lib/server/consent-wording');
    receipts = await import('../../src/lib/server/receipts');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('gate 19, 13: where his phone did not say which words it showed, the receipt and its file say so; where it did, they do not', async () => {
    const { asText, UNSEEN } = await import('../../src/lib/receipt-file'), a = await join(), known = words.wordings().get('crisis_request_once')!.version;
    await id.recordOnceConsent(a, 'crisis_request_once', randomUUID(), new Date()); await id.recordOnceConsent(a, 'crisis_request_once', randomUUID(), new Date(), false, known);
    await id.recordConsent(a, 'research', false, { wordingVersion: 'never-published' });
    const [late, told, not] = await receipts.receipts(a);
    expect([not.unseen, told.unseen, late.unseen]).toEqual([true, false, true]); expect(asText(not)).toContain(UNSEEN); expect(asText(told)).not.toContain(UNSEEN);
  });

  it('lists every record he has, newest first, each with the exact words of its wording version', async () => {
    const me = await join();
    const { rows } = await op.query(`SELECT count(*)::int AS n FROM operational.consent_records WHERE account_id = $1`, [me]);
    const list = await receipts.receipts(me);
    expect(list.length).toBe(rows[0].n);
    expect(list.length).toBeGreaterThan(0);
    for (let i = 1; i < list.length; i++) expect(list[i - 1].at >= list[i].at).toBe(true);
    for (const r of list) {
      const { rows: wr } = await op.query(`SELECT wording FROM operational.consent_wordings WHERE version = $1`, [r.version]);
      expect(r.wording).toBe(wr[0].wording);
    }
  });

  it('a withdrawal is a new receipt on top, and the earlier yes stays listed (append-only)', async () => {
    const me = await join();
    await id.recordConsent(me, 'crisis_features', true);
    await id.recordConsent(me, 'crisis_features', false);
    const list = await receipts.receipts(me);
    const cf = list.filter((r) => r.wording === words.wordings().get('crisis_features')!.wording);
    expect(cf[0].granted).toBe(false);
    expect(cf.some((r) => r.granted)).toBe(true);
  });

  it('a one-off yes for a single help request is listed and marked as one-off', async () => {
    const me = await join();
    await id.recordOnceConsent(me, 'crisis_request_once', randomUUID(), new Date());
    const once = (await receipts.receipts(me)).filter((r) => r.title === 'Sending one help request');
    expect(once).toHaveLength(1);
    expect(once[0].status).toBe('Yes, that once');
    expect(once[0].granted).toBe(true);
  });

  it('never shows another man\'s records, and no row carries an account id', async () => {
    const a = await join();
    const b = await join();
    await id.recordConsent(b, 'research', true);
    const mine = await receipts.receipts(a);
    const { rows } = await op.query(`SELECT count(*)::int AS n FROM operational.consent_records WHERE account_id = $1`, [a]);
    expect(mine.length).toBe(rows[0].n);
    expect(JSON.stringify(mine)).not.toContain(a);
    expect(JSON.stringify(mine)).not.toContain(b);
    for (const r of mine) expect(Object.keys(r).sort()).toEqual(['at', 'canChange', 'granted', 'listTitle', 'n', 'status', 'title', 'unseen', 'version', 'when', 'wording']);
  });
});
