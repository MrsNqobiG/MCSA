import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

/**
 * Tier-1: the MCS2 field format (security brief WP-3, data self-defence D1, Master Plan 2.4). The format is permanent once
 * rows exist, so the known-answer vector below is fixed on purpose: if this file has to change for a format reason, stop.
 * No database: the format is pure. Keys here are synthetic.
 */
const KEY_A = 'ab'.repeat(32);
const KEY_B = 'cd'.repeat(32);
const LEGACY = 'ef'.repeat(32);
const BASE = { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'unit-test-session-secret-32-chars-min-x' };
const ROW = 'row-ref-for-the-format-test';
const ALL = ['crisis.ticket.content', 'care.message.content', 'expert.question.content', 'expert.answer.content', 'clinical.checkin.mood', 'expert.registration', 'grootman.goal.title', 'grootman.goal.step', 'grootman.goal.tweak', 'plan.backer.title', 'plan.backer.step', 'plan.backer.tweak', 'fund.request.note', 'fund.request.answer', 'contact.note.body', 'contact.note.answer', 'staff.alert.device', 'staff.alert.phone', 'auth.totp_secret', 'auth.mfa_pending'] as const;

async function load(extra: Record<string, string | undefined>) {
  vi.resetModules();
  vi.doMock('$lib/server/private-env.js', () => ({ env: { ...BASE, FIELD_WRITE_FORMAT: 'mcs2', ...extra } }));
  return import('../../src/lib/server/crypto');
}
const ring = { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '1' };

/** The v1 layout exactly as tools/seed-demo.mjs writes it: iv(12) || tag(16) || ct, the raw key, no associated data. */
function v1Blob(plaintext: string, keyHex = LEGACY, iv = randomBytes(12)) {
  const c = createCipheriv('aes-256-gcm', Buffer.from(keyHex, 'hex'), iv);
  const ct = Buffer.concat([c.update(plaintext, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]);
}

/** An independent reader, from node primitives only: it spells out the salt, the info, the associated data and the offsets. */
function readByHand(blob: Buffer, keyHex: string, purpose: string, rowRef: string) {
  const sub = Buffer.from(hkdfSync('sha256', Buffer.from(keyHex, 'hex'), 'mcsa-field-v2', purpose, 32));
  const d = createDecipheriv('aes-256-gcm', sub, blob.subarray(5, 17));
  d.setAAD(Buffer.from(`mcsa:v2:${purpose}:${rowRef}`, 'utf8'));
  d.setAuthTag(blob.subarray(17, 33));
  return Buffer.concat([d.update(blob.subarray(33)), d.final()]).toString('utf8');
}

describe('MCS2 format (Tier 1)', () => {
  beforeEach(() => vi.doUnmock('$lib/server/private-env.js'));

  it('asking whether a value opens: only a "no" is counted for the monitor, and the other question counts nothing', async () => {
    const c = await load(ring), m = await import('../../src/lib/server/metrics');
    const good = c.seal('crisis.ticket.content', ROW, 'SYNTH'), counted = () => m.snapshotAndReset().failOpen.field_unreadable;
    counted();
    expect([c.canOpen('crisis.ticket.content', ROW, good), counted()]).toEqual([true, 0]);
    expect([c.canOpen('crisis.ticket.content', 'another row', good), counted()]).toEqual([false, 1]);
    expect([c.wouldOpen('crisis.ticket.content', 'another row', good), counted()]).toEqual([false, 0]);
  });

  it('opens the fixed known-answer vector: the bytes on disk can never silently change', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: LEGACY, FIELD_KEYS: `1:${LEGACY},7:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '7', ALLOW_LEGACY_FIELD_FORMAT: 'false' });
    const blob = Buffer.from('4d435332070102030405060708090a0b0ccb574fb2e58409d6ed9cd43ded02cfd626a67a7110', 'hex');
    expect(m.open('clinical.checkin.mood', ROW, blob)).toBe('heavy');
  });

  it('writes MCS2 || keyId || iv(12) || tag(16) || ct, readable by an independent reader', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: LEGACY, FIELD_KEYS: `1:${LEGACY},2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2' });
    const blob = m.seal('crisis.ticket.content', ROW, 'héavy words');
    expect(blob.subarray(0, 4).toString('latin1')).toBe('MCS2');
    expect(blob[4]).toBe(2);
    expect(blob.length).toBe(4 + 1 + 12 + 16 + Buffer.byteLength('héavy words', 'utf8'));
    expect(readByHand(blob, KEY_B, 'crisis.ticket.content', ROW)).toBe('héavy words');
  });

  it('round-trips every purpose, including empty text and non-Latin text', async () => {
    const m = await load(ring);
    for (const purpose of ALL) {
      for (const text of ['', 'plain', 'ngiyakhathala 😔']) expect(m.open(purpose, ROW, m.seal(purpose, ROW, text))).toBe(text);
    }
  });

  it('never repeats a nonce', async () => {
    const m = await load(ring);
    const a = m.seal('auth.totp_secret', ROW, 'same');
    const b = m.seal('auth.totp_secret', ROW, 'same');
    expect(a.subarray(5, 17).equals(b.subarray(5, 17))).toBe(false);
  });

  for (const legacy of ['true', 'false']) {
    it(`a value moved to another row or purpose does not open (legacy reading ${legacy})`, async () => {
      const m = await load({ ...ring, ALLOW_LEGACY_FIELD_FORMAT: legacy });
      expect(m.seal('expert.registration', 'row-1', 'x')[4]).toBe(1); // id 1 is the old key, so v1 is tried with the right key too
      const blob = m.seal('expert.registration', 'row-1', 'secret');
      expect(() => m.open('expert.registration', 'row-2', blob)).toThrow('field could not be opened');
      expect(() => m.open('auth.totp_secret', 'row-1', blob)).toThrow('field could not be opened');
    });

    it(`one changed byte anywhere in the value does not open (legacy reading ${legacy})`, async () => {
      const m = await load({ ...ring, ALLOW_LEGACY_FIELD_FORMAT: legacy });
      const blob = m.seal('crisis.ticket.content', ROW, 'secret');
      for (let i = 0; i < blob.length; i++) {
        const bad = Buffer.from(blob);
        bad[i] ^= 0x01;
        expect(() => m.open('crisis.ticket.content', ROW, bad), `byte ${i}`).toThrow('field could not be opened');
      }
    });

    it(`a cut-short value does not open at any length (legacy reading ${legacy})`, async () => {
      const m = await load({ ...ring, ALLOW_LEGACY_FIELD_FORMAT: legacy });
      for (const text of ['secret', '']) { // the empty one: a tag cut to 4 bytes would otherwise still verify
        const blob = m.seal('crisis.ticket.content', ROW, text);
        for (let n = 0; n < blob.length; n++) expect(() => m.open('crisis.ticket.content', ROW, blob.subarray(0, n)), `length ${n}`).toThrow('field could not be opened');
      }
    });
  }

  it('the subkey is per purpose: the master key alone does not read the value', async () => {
    const m = await load(ring);
    const blob = m.seal('crisis.ticket.content', ROW, 'secret');
    const d = createDecipheriv('aes-256-gcm', Buffer.from(KEY_A, 'hex'), blob.subarray(5, 17));
    d.setAAD(Buffer.from(`mcsa:v2:crisis.ticket.content:${ROW}`, 'utf8'));
    d.setAuthTag(blob.subarray(17, 33));
    expect(() => Buffer.concat([d.update(blob.subarray(33)), d.final()])).toThrow();
  });

  it('rotation: a value sealed under an old key id still opens after the active id changes, and new values use the new id', async () => {
    const before = await load({ ...ring, FIELD_ACTIVE_KEY_ID: '1' });
    const old = before.seal('clinical.checkin.mood', ROW, 'okay');
    expect(old[4]).toBe(1);
    const after = await load({ ...ring, FIELD_ACTIVE_KEY_ID: '2', ALLOW_LEGACY_FIELD_FORMAT: 'false' });
    expect(after.open('clinical.checkin.mood', ROW, old)).toBe('okay');
    const fresh = after.seal('clinical.checkin.mood', ROW, 'okay');
    expect(fresh[4]).toBe(2);
    expect(readByHand(fresh, KEY_B, 'clinical.checkin.mood', ROW)).toBe('okay');
  });

  it('a half sign-in token opens only under the key in use now: an old key, kept for stored words, can not make one', async () => {
    const old = (await load(ring)).seal('auth.mfa_pending', ROW, 'synthetic token');
    const now = await load({ ...ring, FIELD_ACTIVE_KEY_ID: '2' });
    expect(() => now.open('auth.mfa_pending', ROW, old)).toThrow('field could not be opened');
    expect(now.open('auth.mfa_pending', ROW, now.seal('auth.mfa_pending', ROW, 'synthetic token'))).toBe('synthetic token');
    expect((await load(ring)).open('auth.mfa_pending', ROW, old), 'the token was a good one').toBe('synthetic token');
  });

  it('a key id that is not in the ring does not open', async () => {
    const before = await load({ ...ring, FIELD_ACTIVE_KEY_ID: '2' });
    const old = before.seal('clinical.checkin.mood', ROW, 'okay');
    const after = await load({ CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '1', ALLOW_LEGACY_FIELD_FORMAT: 'false' });
    expect(() => after.open('clinical.checkin.mood', ROW, old)).toThrow('field could not be opened');
  });

  it('a key id rewritten to another id in the ring does not open', async () => {
    const m = await load(ring);
    const bad = m.seal('clinical.checkin.mood', ROW, 'okay');
    bad[4] = 2;
    expect(() => m.open('clinical.checkin.mood', ROW, bad)).toThrow('field could not be opened');
  });

  it('with no FIELD_KEYS, CLINICAL_FIELD_KEY is key id 1', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: KEY_A });
    const blob = m.seal('auth.totp_secret', ROW, 'x');
    expect(blob[4]).toBe(1);
    expect(readByHand(blob, KEY_A, 'auth.totp_secret', ROW)).toBe('x');
  });

  it('with no key at all, sealing refuses rather than writing anything', async () => {
    const m = await load({});
    expect(() => m.seal('auth.totp_secret', ROW, 'x')).toThrow('no field key configured');
  });

  it('L942: until the settings say mcs2 the older columns are written so the version before can read them, and this one reads both', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: LEGACY, FIELD_WRITE_FORMAT: undefined }), never = ['care.message.content', 'expert.question.content', 'expert.answer.content', 'auth.mfa_pending'];
    for (const purpose of ALL) {
      const blob = m.seal(purpose, ROW, 'héavy words');
      expect(m.open(purpose, ROW, blob), purpose).toBe('héavy words');
      const d = createDecipheriv('aes-256-gcm', Buffer.from(LEGACY, 'hex'), blob.subarray(0, 12)); d.setAuthTag(blob.subarray(12, 28));
      const before = () => Buffer.concat([d.update(blob.subarray(28)), d.final()]).toString('utf8'); // the reader of the version before
      if (never.includes(purpose)) { expect(blob.subarray(0, 4).toString('latin1'), purpose).toBe('MCS2'); expect(before, purpose).toThrow(); } else expect(before(), purpose).toBe('héavy words');
    }
    expect((await load({ CLINICAL_FIELD_KEY: LEGACY })).seal('auth.totp_secret', ROW, 'x').subarray(0, 4).toString('latin1')).toBe('MCS2');
  });

  it('with no CLINICAL_FIELD_KEY the old writer refuses, and says which setting is missing', async () => {
    const m = await load({});
    expect(() => m.encryptField('x')).toThrow('CLINICAL_FIELD_KEY not configured');
  });

  it('legacy v1 values open while allowed, from encryptField and from the seed tool layout', async () => {
    for (const setting of [undefined, 'true']) {
      const m = await load({ CLINICAL_FIELD_KEY: LEGACY, ALLOW_LEGACY_FIELD_FORMAT: setting });
      expect(m.open('auth.totp_secret', ROW, m.encryptField('from the app'))).toBe('from the app');
      expect(m.open('auth.totp_secret', ROW, v1Blob('from the seed tool'))).toBe('from the seed tool');
    }
  });

  it('#44: a v1 value never opens under care.message.content, even while legacy reading is allowed (no v1 row can exist)', async () => {
    for (const setting of [undefined, 'true']) {
      const m = await load({ CLINICAL_FIELD_KEY: LEGACY, ALLOW_LEGACY_FIELD_FORMAT: setting });
      for (const p of ['care.message.content', 'expert.question.content', 'expert.answer.content'] as const) {
        expect(() => m.open(p, ROW, m.encryptField('copied in'))).toThrow('field could not be opened');
        expect(() => m.open(p, ROW, v1Blob('copied in'))).toThrow('field could not be opened');
        expect(m.open(p, ROW, m.seal(p, ROW, 'real'))).toBe('real');
      }
    }
  });

  it('key rotation part A: a v1 value never opens as the MFA half-sign-in token (a cookie the holder controls), while legacy reading is on', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: LEGACY });
    const v1 = v1Blob(JSON.stringify({ accountId: 'x', exp: Date.now() + 60_000 }));
    expect(() => m.open('auth.mfa_pending', 'mfa-pending', v1)).toThrow('field could not be opened');
    expect(m.open('contact.note.body', ROW, v1Blob('words written before this')), 'the other new purposes hold v1 rows until the re-seal').toBe('words written before this');
  });

  it('legacy v1 values do not open once legacy reading is off; v2 values still do', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: LEGACY, ALLOW_LEGACY_FIELD_FORMAT: 'false' });
    expect(() => m.open('auth.totp_secret', ROW, m.encryptField('old'))).toThrow('field could not be opened');
    expect(() => m.open('auth.totp_secret', ROW, v1Blob('old'))).toThrow('field could not be opened');
    expect(m.open('auth.totp_secret', ROW, m.seal('auth.totp_secret', ROW, 'new'))).toBe('new');
  });

  it('key rotation part B: with key 1 retired, values under key 2 open, new ones go under key 2, and a v1 value or a key-1 value is refused', async () => {
    const old = await load({ CLINICAL_FIELD_KEY: LEGACY, FIELD_KEYS: `1:${LEGACY},2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '1' });
    const underOne = old.seal('crisis.ticket.content', ROW, 'synthetic under key 1');
    const v1 = old.encryptField('synthetic v1');
    const m = await load({ FIELD_KEYS: `2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2', ALLOW_LEGACY_FIELD_FORMAT: 'false' });
    const fresh = m.seal('crisis.ticket.content', ROW, 'synthetic under key 2');
    expect(fresh[4]).toBe(2);
    expect(m.open('crisis.ticket.content', ROW, fresh)).toBe('synthetic under key 2');
    expect(() => m.open('crisis.ticket.content', ROW, underOne)).toThrow('field could not be opened');
    expect(() => m.open('crisis.ticket.content', ROW, v1)).toThrow('field could not be opened');
  });

  it('isCurrent (the re-seal tool\'s test): true only for MCS2 under the active key that opens for this purpose and row', async () => {
    const m = await load(ring); // active 1
    const one = m.seal('grootman.goal.title', ROW, 'synthetic');
    expect(m.isCurrent('grootman.goal.title', ROW, one)).toBe(true);
    expect(m.isCurrent('grootman.goal.title', 'another-row', one), 'another row').toBe(false);
    expect(m.isCurrent('grootman.goal.step', ROW, one), 'another column').toBe(false);
    expect(m.isCurrent('grootman.goal.title', ROW, m.encryptField('synthetic')), 'v1').toBe(false);
    expect(m.isCurrent('grootman.goal.title', ROW, Buffer.from('MCS2')), 'a bare header').toBe(false);
    expect(m.isCurrent('grootman.goal.title', ROW, 'MCS2\u0001' as unknown as Buffer), 'not a Buffer').toBe(false);
    expect(m.isCurrent('grootman.goal.title', ROW, new Uint8Array(one) as unknown as Buffer), 'the same bytes, not a Buffer').toBe(false);
    const forged = Buffer.from(one); forged[4] = 2; // claims the other key in the ring
    expect(m.isCurrent('grootman.goal.title', ROW, forged)).toBe(false);
    const next = await load({ ...ring, FIELD_ACTIVE_KEY_ID: '2' });
    expect(next.isCurrent('grootman.goal.title', ROW, one), 'under a key that is no longer the active one').toBe(false);
    expect(next.isCurrent('grootman.goal.title', ROW, next.seal('grootman.goal.title', ROW, 'synthetic'))).toBe(true);
    expect(() => next.isCurrent('not.a.purpose' as never, ROW, one)).toThrow('unknown field purpose');
    expect(() => next.isCurrent('grootman.goal.title', '', one)).toThrow('row reference required');
  });

  it('a v1 value whose random iv happens to start with MCS2 still opens', async () => {
    const iv = Buffer.concat([Buffer.from('MCS2', 'latin1'), Buffer.from([1]), randomBytes(7)]);
    const m = await load({ FIELD_KEYS: `1:${LEGACY},2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2', CLINICAL_FIELD_KEY: LEGACY });
    expect(m.open('expert.registration', ROW, v1Blob('chance', LEGACY, iv))).toBe('chance');
  });

  it('a v1 value with a cut-down tag is refused by open() and by the old reader, though GCM alone would take a 4-byte tag', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: LEGACY });
    const whole = v1Blob('');
    expect(whole.length).toBe(28);
    expect(m.open('auth.totp_secret', ROW, whole)).toBe('');
    expect(() => m.decryptField(whole.subarray(0, 16))).toThrow();
    expect(() => m.open('auth.totp_secret', ROW, whole.subarray(0, 16))).toThrow('field could not be opened');
  });

  it('a value that is not a Buffer gives the one plain failure', async () => {
    const m = await load(ring);
    for (const bad of [null, undefined, 'text', 7]) expect(() => m.open('auth.totp_secret', ROW, bad as never)).toThrow('field could not be opened');
  });

  it('a seal value does not open through the old reader', async () => {
    const m = await load({ CLINICAL_FIELD_KEY: KEY_A });
    expect(() => m.decryptField(m.seal('auth.totp_secret', ROW, 'x'))).toThrow();
  });

  it('the purpose list is closed: exactly these 20, frozen, and anything else throws both ways', async () => {
    const m = await load(ring);
    expect([...m.FIELD_PURPOSES]).toEqual([...ALL]);
    expect(Object.isFrozen(m.FIELD_PURPOSES)).toBe(true);
    const good = m.seal('auth.totp_secret', ROW, 'x');
    for (const bad of ['auth.totp', 'AUTH.TOTP_SECRET', '', 'constructor', '__proto__']) {
      expect(() => m.seal(bad as never, ROW, 'x')).toThrow('unknown field purpose');
      expect(() => m.open(bad as never, ROW, good)).toThrow('unknown field purpose');
    }
  });

  it('a row reference is required both ways', async () => {
    const m = await load(ring);
    const good = m.seal('auth.totp_secret', ROW, 'x');
    for (const bad of ['', undefined, null, 7]) {
      expect(() => m.seal('auth.totp_secret', bad as never, 'x')).toThrow('row reference required');
      expect(() => m.open('auth.totp_secret', bad as never, good)).toThrow('row reference required');
    }
  });

  it('failures name no text, row or key', async () => {
    const m = await load(ring);
    const blob = m.seal('crisis.ticket.content', 'row-secret-id', 'the-secret-words');
    let message = '';
    try { m.open('crisis.ticket.content', 'row-other-id', blob); } catch (e) { message = String(e); }
    expect(message).not.toBe('');
    for (const leak of ['the-secret-words', 'row-other-id', 'row-secret-id', KEY_A, KEY_B]) expect(message).not.toContain(leak);
  });
});

describe('field key settings make env() refuse when wrong (what a running server then serves: see the /help loop)', () => {
  beforeEach(() => vi.doUnmock('$lib/server/private-env.js'));
  async function start(extra: Record<string, string | undefined>) {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { ...BASE, FIELD_WRITE_FORMAT: 'mcs2', ...extra } }));
    return (await import('../../src/lib/server/env')).env;
  }

  const WRONG: [string, Record<string, string>, string][] = [
    ['a new key under id 1 once CLINICAL_FIELD_KEY is gone', { FIELD_KEYS: `1:${KEY_A},2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2', ALLOW_LEGACY_FIELD_FORMAT: 'false' }, 'FIELD_KEYS'],
    ['id 0', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `0:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '0' }, 'FIELD_KEYS'],
    ['id 256', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},256:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '256' }, 'FIELD_KEYS'],
    ['a short key', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A.slice(2)}`, FIELD_ACTIVE_KEY_ID: '1' }, 'FIELD_KEYS'],
    ['a repeated id', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},1:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '1' }, 'FIELD_KEYS'],
    ['a stray comma', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},`, FIELD_ACTIVE_KEY_ID: '1' }, 'FIELD_KEYS'],
    ['no active id', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A}` }, 'FIELD_ACTIVE_KEY_ID'],
    ['an active id outside the ring', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '2' }, 'FIELD_ACTIVE_KEY_ID'],
    ['a hex-looking active id', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},16:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '0x10' }, 'FIELD_ACTIVE_KEY_ID'],
    ['an active id other than 1 with no ring', { CLINICAL_FIELD_KEY: KEY_A, FIELD_ACTIVE_KEY_ID: '2' }, 'FIELD_ACTIVE_KEY_ID'],
    ['a legacy setting that is neither true nor false', { CLINICAL_FIELD_KEY: KEY_A, ALLOW_LEGACY_FIELD_FORMAT: 'False' }, 'ALLOW_LEGACY_FIELD_FORMAT'],
    // Rows sealed with no ring are under key id 1 = CLINICAL_FIELD_KEY. A ring that gives id 1 another key, or drops it, strands them.
    ['id 1 given a different key from CLINICAL_FIELD_KEY', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '1' }, 'FIELD_KEYS'],
    ['a ring that leaves out CLINICAL_FIELD_KEY as id 1', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2' }, 'FIELD_KEYS'],
    ['a ring with no CLINICAL_FIELD_KEY, while every writer still needs it', { FIELD_KEYS: `1:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '1' }, 'CLINICAL_FIELD_KEY'],
    ['the same, with legacy reading said out loud to be on', { FIELD_KEYS: `2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2', ALLOW_LEGACY_FIELD_FORMAT: 'true' }, 'CLINICAL_FIELD_KEY'],
    // Part B retires key 1 only by taking CLINICAL_FIELD_KEY away with it: a key still set is never silently unused.
    ['legacy reading off, CLINICAL_FIELD_KEY still set, and left out of the ring', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2', ALLOW_LEGACY_FIELD_FORMAT: 'false' }, 'CLINICAL_FIELD_KEY'],
    ['the same key under two ids', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},2:${KEY_A.toUpperCase()}`, FIELD_ACTIVE_KEY_ID: '2' }, 'FIELD_KEYS'],
    ['CLINICAL_FIELD_KEY under an id other than 1', { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `2:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '2' }, 'FIELD_KEYS']
  ];
  for (const [name, settings, field] of WRONG) {
    it(`${name}: refuses, names the setting, prints no key`, async () => {
      const env = await start(settings);
      let message = '';
      try { env(); } catch (e) { message = String(e); }
      expect(message).toContain('REFUSING TO START');
      expect(message).toContain(field);
      for (const leak of [KEY_A, KEY_B, KEY_A.slice(2)]) expect(message).not.toContain(leak);
    });
  }

  it('L942: until the settings say mcs2, the active key stays 1 and the old form stays readable: refused by name otherwise', async () => {
    const two = { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},2:${KEY_B}` };
    const says = async (more: Record<string, string | undefined>) => { const env = await start(more); try { env(); return 'starts'; } catch (e) { return String(e); } };
    for (const form of [undefined, 'v1']) {
      expect(await says({ ...two, FIELD_ACTIVE_KEY_ID: '2', FIELD_WRITE_FORMAT: form })).toMatch(/REFUSING TO START[\s\S]*FIELD_WRITE_FORMAT/);
      expect(await says({ CLINICAL_FIELD_KEY: KEY_A, ALLOW_LEGACY_FIELD_FORMAT: 'false', FIELD_WRITE_FORMAT: form })).toMatch(/REFUSING TO START[\s\S]*FIELD_WRITE_FORMAT/);
      for (const ok of [{ ...two, FIELD_ACTIVE_KEY_ID: '1' }, { CLINICAL_FIELD_KEY: KEY_A }, {}]) expect(await says({ ...ok, FIELD_WRITE_FORMAT: form })).toBe('starts');
    }
    expect(await says({ CLINICAL_FIELD_KEY: KEY_A, FIELD_WRITE_FORMAT: 'v2' }), 'a word it does not know').toContain('FIELD_WRITE_FORMAT');
  });

  it('starts with a right ring, with a lone CLINICAL_FIELD_KEY, and with neither set', async () => {
    const rotating = { CLINICAL_FIELD_KEY: KEY_A.toUpperCase(), FIELD_KEYS: `1:${KEY_A},2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2' }; // hex case does not matter
    for (const ok of [ring, rotating, { CLINICAL_FIELD_KEY: KEY_A }, { CLINICAL_FIELD_KEY: KEY_A, FIELD_ACTIVE_KEY_ID: '1' }, {}, { CLINICAL_FIELD_KEY: KEY_A, FIELD_KEYS: `1:${KEY_A},255:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '255' }]) {
      expect((await start(ok))().AGE_POLICY).toBe('18_PLUS');
    }
  });

  it('a database and no key at all: the server still starts (a man can still ask for help), the release does not go out', async () => {
    const REAL = randomBytes(32).toString('hex'), release = async (more: Record<string, string>) => { await start(more); return (await import('../../src/lib/server/env')).releaseEnv; };
    const db = { PG_URL_CLINICAL: 'postgres://u:p@localhost/x' };
    expect((await start(db))().AGE_POLICY).toBe('18_PLUS');
    vi.stubEnv('PG_URL_OWNER', undefined); // the release tool's own setting: read from the shell, not declared for the app
    // every store the app asks for a connection to, read from its own code: a new one can't be left out here
    const { readdirSync, readFileSync } = await import('node:fs'), used = [...new Set(readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|js)$/.test(f)).flatMap((f) => [...readFileSync('src/' + f, 'utf8').matchAll(/getPool\('(\w+)'\)/g)].map((m) => m[1].toUpperCase())))].sort();
    expect(used).toContain('ANALYTICS'); used.push('CHANNEL'); // no page asks for it yet; the store and its role exist
    const all = Object.fromEntries(used.map((s) => [`PG_URL_${s}`, `postgres://u_${s.toLowerCase()}:p@localhost/x`]));
    expect(await release(all)).toThrow(/REFUSING TO START[\s\S]*FIELD_KEYS/);
    for (const ok of [{ ...all, CLINICAL_FIELD_KEY: REAL }, {}]) expect(await release(ok)).not.toThrow();
    // one store left out or mistyped: named, before any migration runs; the running server is not refused for it
    for (const s of Object.keys(all)) { const { [s]: _, ...rest } = all; expect(await release({ ...rest, CLINICAL_FIELD_KEY: REAL }), s).toThrow(`REFUSING TO START: ${s}: not set`); expect((await start({ ...rest, CLINICAL_FIELD_KEY: REAL }))().AGE_POLICY).toBe('18_PLUS'); }
    // one login under two names would hold two store roles, and the owner's holds everything: both named, before anything is changed
    const right = { ...all, CLINICAL_FIELD_KEY: REAL }; expect(await release({ ...right, PG_URL_CLINICAL: all.PG_URL_OPERATIONAL })).toThrow('REFUSING TO START: PG_URL_OPERATIONAL, PG_URL_CLINICAL: the same database login'); expect((await start({ ...right, PG_URL_CLINICAL: all.PG_URL_OPERATIONAL }))().AGE_POLICY, 'a running server is not refused for it').toBe('18_PLUS');
    // an address that can't be right: every form a man sends would be refused
    for (const [origin, ok] of [['https://mcsa.example', true], ['http://localhost:3000', true], ['http://127.0.0.1:3000', true], ['http://localhost', true], ['http://mcsa.example', false], ['http://localhost.mcsa.example', false], ['', true], ['mcsa.example', false], ['https://mcsa.example/', false], ['https://mcsa.example/help', false], ['ftp://mcsa.example', false]] as const) { vi.stubEnv('ORIGIN', origin); const r = await release(right); vi.stubEnv('ORIGIN', origin); if (ok) expect(r, origin).not.toThrow(); else expect(r, origin).toThrow('REFUSING TO START: ORIGIN'); }
    vi.stubEnv('ORIGIN', undefined);
    vi.stubEnv('PG_URL_OWNER', 'postgres://owner:p@localhost/x'); try { expect(await release(right)).not.toThrow(); vi.stubEnv('PG_URL_OWNER', all.PG_URL_AUDIT); expect(await release(right)).toThrow('PG_URL_AUDIT, PG_URL_OWNER: the same database login'); expect(await release({})).toThrow('PG_URL_OPERATIONAL, PG_URL_CLINICAL, PG_URL_ANALYTICS, PG_URL_AUDIT, PG_URL_CHANNEL, PG_URL_MONITOR: not set'); } finally { vi.unstubAllEnvs(); }
    // the examples in the public .env.example are not secrets; the one it can only still read with, until the re-seal has run, is not refused
    const example = Object.fromEntries([...readFileSync('.env.example', 'utf8').matchAll(/^(CLINICAL_FIELD_KEY|SESSION_SECRET|PG_URL_\w+)=(\S+)/gm)].map((m) => [m[1], m[2]])); expect(Object.keys(example).sort()).toEqual(['CLINICAL_FIELD_KEY', ...Object.keys(all), 'PG_URL_OWNER', 'SESSION_SECRET'].sort()); vi.stubEnv('ORIGIN', '');
    for (const [name, value] of Object.entries(example)) { const word = name === 'CLINICAL_FIELD_KEY' ? 'FIELD_KEYS' : name; if (name === 'PG_URL_OWNER') vi.stubEnv(name, value); expect(await release({ ...right, [name]: value }), name).toThrow(`REFUSING TO START: ${word}: `); if (name === 'PG_URL_OWNER') { vi.stubEnv(name, undefined); continue; } expect((await start({ ...right, [name]: value }))().AGE_POLICY, 'a running server is not refused for it').toBe('18_PLUS'); }
    const two = Object.fromEntries(['PG_URL_CLINICAL', 'PG_URL_AUDIT'].map((n) => [n, example[n]])); expect(await release({ ...right, ...two })).toThrow('REFUSING TO START: PG_URL_CLINICAL, PG_URL_AUDIT: the password is the example');
    expect(await release({ ...right, SESSION_SECRET: 'synthetic-only-change-me-0123456789abcdef', PG_URL_AUDIT: 'postgres://u_audit:synth-change-me@localhost/x' }), 'only what starts as the example does').not.toThrow();
    expect(await release({ ...right, PG_URL_AUDIT: 'postgres://u_audit:synth%ZZ@localhost/x' }), 'the tool that names it runs after the migrations: too late').toThrow('REFUSING TO START: PG_URL_AUDIT: not a valid address'); await release({ ...right, PG_URL_AUDIT: 'postgres://u_audit:synth%ZZ@localhost/x' }).then((f) => { try { f(); } catch (e) { expect(String(e)).not.toContain('synth'); } });
    const ring = { ...right, CLINICAL_FIELD_KEY: example.CLINICAL_FIELD_KEY, FIELD_KEYS: `1:${example.CLINICAL_FIELD_KEY},2:${REAL}`, FIELD_WRITE_FORMAT: 'mcs2' };
    expect(await release({ ...ring, FIELD_ACTIVE_KEY_ID: '2' })).not.toThrow(); expect(await release({ ...ring, FIELD_ACTIVE_KEY_ID: '1' })).toThrow('FIELD_KEYS: the key in use is the example');
  });

  it('key rotation part B: once the re-seal has run and legacy reading is off, key 1 can be retired (CLINICAL_FIELD_KEY taken away with it)', async () => {
    for (const ok of [
      { FIELD_KEYS: `2:${KEY_B}`, FIELD_ACTIVE_KEY_ID: '2', ALLOW_LEGACY_FIELD_FORMAT: 'false' },
      { FIELD_KEYS: `2:${KEY_B},3:${KEY_A}`, FIELD_ACTIVE_KEY_ID: '3', ALLOW_LEGACY_FIELD_FORMAT: 'false' }
    ]) expect((await start(ok))().AGE_POLICY).toBe('18_PLUS');
  });
});
