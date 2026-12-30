// F386 (N110): a professional's card. What it shows to anybody, and which marks a message may carry. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { CARD, DM_CARD, cardLink } from '../../src/lib/share-card.js';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 refer-brother SKIPPED: database not configured.');
describe('F386: the mark', () => {
  it('is a name MCSA gave, never an address, and only a private message may carry it', () => {
    expect(cardLink('pro:some_pro')).toMatchObject({ href: '/pros/some_pro', help: false });
    for (const bad of ['pro:', 'pro:ab', 'pro:../help', 'pro:a b c', 'pro:https://example.org', 'pro:' + 'a'.repeat(25)]) { expect(DM_CARD.test(bad), bad).toBe(false); expect(cardLink(bad), bad).toBeNull(); }
    expect(CARD.test('pro:some_pro')).toBe(false); // posts and crews use this one
  });
});
describe.skipIf(!HAVE_DB)('F386: the card', async () => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await db.connect();
  afterAll(() => db.end());
  const { signUp } = await import('../../src/lib/server/identity');
  const { publicPro } = await import('../../src/lib/server/experts');
  const person = async (role: 'member' | 'expert') => {
    const handle = 'Rb_' + randomBytes(5).toString('hex'), r = await signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return { id: r.accountId, handle };
  };
  it('shows a checked professional without the real name, and nobody else', async () => {
    const pro = await person('expert'), man = await person('member');
    expect(await publicPro(pro.handle)).toBeNull(); // not checked yet
    await db.query("UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1", [pro.id]);
    await db.query("INSERT INTO operational.expert_profiles (account_id, profession, years_band, real_name, council, registration_shown, name_asked_at, name_checked_at) VALUES ($1, 'Social worker', '1–3', 'Synthetic Realname', 'SACSSP', 'SYN-1', now(), now())", [pro.id]);
    const card = await publicPro(pro.handle.toLowerCase());
    expect(card).toMatchObject({ handle: pro.handle, profession: 'Social worker' });
    expect(Object.keys(card!).sort()).toEqual(['bio', 'handle', 'languages', 'modes', 'profession', 'topics']);
    expect(JSON.stringify(card)).not.toContain('Realname');
    expect(await publicPro(man.handle)).toBeNull();
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [pro.id]);
    expect(await publicPro(pro.handle)).toBeNull();
  });
  it('the database refuses a mark of another shape', async () => {
    const [a, b] = [await person('member'), await person('member')];
    const t = (await db.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid,$2::uuid), GREATEST($1::uuid,$2::uuid), $1) RETURNING id', [a.id, b.id])).rows[0].id;
    const put = (card: string) => db.query("INSERT INTO operational.dm_messages (thread_id, sender_id, body, card) VALUES ($1, $2, 'x', $3)", [t, a.id, card]);
    await put('pro:some_pro'); await put('help');
    await expect(put('pro:../x')).rejects.toThrow(/dm_messages_card_check/);
  });
});
