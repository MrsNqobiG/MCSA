import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** MD-13 (L975): words on a rally that everybody could read while no moderator was on. Words the review queue has are never here and can't be removed here. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 unchecked words SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('words nobody checked yet', () => {
  let u: typeof import('../../src/lib/server/unchecked-words'), page: any, db: pg.Client, man: string, other: string, mod: string, rally: string;
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['uw_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const word = async (by = other, hours = 10, body = 'synthetic word') => (await db.query(`INSERT INTO operational.posts (account_id, room_id, parent_id, body, created_at) VALUES ($1, 'father', $2, $3, now() - make_interval(hours => $4)) RETURNING id`, [by, rally, body, hours])).rows[0].id as string;
  const flag = (id: string, status = 'open') => db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, status) VALUES ($1, $2, 'distress', '{synthetic}', 'synthetic', $3)`, [id, other, status]);
  const me = (id = mod, role = 'moderator') => ({ accountId: id, role });
  const ids = async (who = me()) => (await u.uncheckedWords(who)).items.filter((i) => i.rally === rally).map((i) => i.id);
  const press = (f: Record<string, string>, s = me()) => (async () => page.actions.decide({ locals: { session: { ...s, expertStatus: 'none', mfaEnrolled: true } }, request: new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) }) }))().catch((e: any) => e);
  const hidden = async (id: string) => (await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [id])).rows[0].hidden;
  beforeAll(async () => {
    [u, page] = await Promise.all([import('../../src/lib/server/unchecked-words'), import('../../src/routes/moderate/unchecked/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    [man, other, mod] = [await account('member'), await account('member'), await account('moderator')];
    return async () => { await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'synthetic'`); await db.query(`DELETE FROM operational.staff_shifts WHERE derived_from = 'uw'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'uw\\_%'`); await db.end(); };
  });
  beforeEach(async () => { await db.query(`DELETE FROM operational.staff_shifts WHERE derived_from = 'uw'`); await db.query(`UPDATE operational.staff_shifts SET ended_at = started_at + interval '1 second' WHERE started_at > now() - interval '2 days'`);
    rally = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body, rally_answer, rally_answered_at, rally_opened_at) VALUES ($1, 'father', 'synthetic rally', 'yes', now(), now() - interval '1 day') RETURNING id`, [man])).rows[0].id; });

  it('oldest first; not what came while a moderator was on, not staff words, not what is checked, hidden or deleted, not his own', async () => {
    const late = await word(other, 2), early = await word(other, 20), during = await word(other, 10); await word(await account('admin'), 9); await word(await account('moderator'), 9);
    await db.query(`INSERT INTO operational.staff_shifts (account_id, started_at, ended_at, derived_from) VALUES ($1, now() - interval '11 hours', now() - interval '9 hours', 'uw')`, [mod]);
    for (const set of ['reviewed_at = now()', 'hidden = true', 'deleted_at = now()']) await db.query(`UPDATE operational.posts SET ${set} WHERE id = $1`, [await word(other, 5)]);
    expect(await ids()).toEqual([early, late]); expect(await ids()).not.toContain(during); expect(await ids(me(other))).toEqual([]);
    await expect(u.uncheckedWords(me(man, 'member'))).rejects.toThrow('forbidden');
  });
  it('keep: it is checked, once, and leaves the list', async () => {
    const w = await word(); expect(await press({ id: w, seen: '0', decision: 'keep' })).toMatchObject({ done: expect.any(String) }); expect(await ids()).toEqual([]); expect(await hidden(w)).toBe(false);
    expect((await db.query('SELECT reviewed_by FROM operational.posts WHERE id = $1', [w])).rows[0].reviewed_by).toBe(mod); expect(await press({ id: w, seen: '0', decision: 'keep' })).toMatchObject({ status: 409 });
  });
  it('remove: with a rule, down, he is told and can ask again, and it is on the list of decisions; without a rule, or with other words than he read, nothing', async () => {
    const w = await word(); expect(await press({ id: w, seen: '0', decision: 'remove', rule: '' })).toMatchObject({ status: 400 }); expect(await press({ id: w, seen: '1', decision: 'remove', rule: 'selling' })).toMatchObject({ status: 409 }); expect(await hidden(w)).toBe(false);
    expect((await db.query('SELECT 1 FROM operational.reports WHERE target_ref = $1', [w])).rowCount).toBe(0);
    expect(await press({ id: w, seen: '0', decision: 'remove', rule: 'selling' })).toMatchObject({ done: expect.any(String) }); expect(await hidden(w)).toBe(true); expect(await ids()).toEqual([]);
    expect((await db.query(`SELECT kind, decided_by FROM operational.staff_notices WHERE target_ref = $1`, [w])).rows).toEqual([{ kind: 'removal', decided_by: mod }]);
    expect((await db.query(`SELECT status, decided_by FROM operational.reports WHERE target_ref = $1`, [w])).rows).toEqual([{ status: 'removed', decided_by: mod }]);
  });
  it('words the review queue has, read there or not yet, are counted and never shown, kept or removed here', async () => {
    for (const status of ['open', 'reviewed']) { const w = await word(other, 6, `not okay ${status}`); await flag(w, status);
      const got = await u.uncheckedWords(me()); expect(got.items.map((i) => i.id)).not.toContain(w); expect(got.withReview).toBeGreaterThan(0); expect(JSON.stringify(got)).not.toContain('not okay');
      for (const decision of ['remove', 'keep']) expect(await press({ id: w, seen: '0', decision, rule: 'selling' })).toMatchObject({ status: 409 });
      expect(await hidden(w)).toBe(false); expect((await db.query('SELECT 1 FROM operational.staff_notices WHERE target_ref = $1', [w])).rowCount).toBe(0); }
  });
  it('words the word list has not been through yet are left alone; words he changed after the moderator went home are on the list', async () => {
    const w = await word(); await db.query('UPDATE operational.posts SET presort_due = true WHERE id = $1', [w]); expect(await ids()).toEqual([]);
    for (const decision of ['remove', 'keep']) expect(await press({ id: w, seen: '0', decision, rule: 'selling' })).toMatchObject({ status: 409 }); expect(await hidden(w)).toBe(false);
    const c = await word(); await db.query(`INSERT INTO operational.staff_shifts (account_id, started_at, ended_at, derived_from) VALUES ($1, now() - interval '11 hours', now() - interval '9 hours', 'uw')`, [mod]); expect(await ids()).toEqual([]);
    await db.query(`UPDATE operational.posts SET edited_at = now() - interval '3 hours' WHERE id = $1`, [c]); expect(await ids()).toEqual([c]);
  });
  it('nobody decides about his own words, and only a moderator or an admin decides', async () => {
    const w = await word(); for (const role of ['member', 'expert']) expect(await press({ id: w, seen: '0', decision: 'keep' }, me(man, role))).toMatchObject({ status: 403 });
    expect(await press({ id: w, seen: '0', decision: 'remove', rule: 'selling' }, me(other))).toMatchObject({ status: 409 }); expect(await hidden(w)).toBe(false);
  });
});
