import { describe, it, expect, beforeAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

/** F40 (MJ-02): the count is men, not taps, of the South African day, and too few men give no number. */
describe('what a man may be told', () => {
  it('goes down to the nearest 5 and says nothing under 10', async () => {
    const { roundedMen } = await import('../../src/lib/server/checkin-today');
    expect([0, 1, 9, 10, 14, 15, 19, 101].map(roundedMen)).toEqual([null, null, null, 10, 10, 15, 15, 100]);
  });
});
describe.skipIf(!process.env.PG_URL_CLINICAL || !process.env.PG_URL_OWNER)('checked in today (Tier 1)', () => {
  let m: typeof import('../../src/lib/server/checkin-today'), owner: pg.Client;
  beforeAll(async () => { m = await import('../../src/lib/server/checkin-today'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return () => owner.end(); });
  const tap = async (who: string, at: string) => owner.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source, at) VALUES ($1, '\\x00', 'app', ${at})`, [who]);
  const midnight = `(date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg')`;

  it('starts at midnight in South Africa, not at midnight UTC', async () => {
    const early = randomUUID(), late = randomUUID();
    await tap(early, `${midnight} + interval '1 second'`); await tap(late, `${midnight} - interval '1 second'`);
    expect(await m.checkedInToday(early)).toBe(true);
    expect(await m.checkedInToday(late)).toBe(false);
  });
  it('one that waited on his phone since yesterday is yesterday\'s', async () => {
    const waited = randomUUID(), today = randomUUID();
    for (const [who, secs] of [[waited, 90_000], [today, 0]] as const) await owner.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source, derived_from, at) VALUES ($1, '\\x00', 'offline_queue', $2, now())`, [who, `queued on device ${secs}s`]);
    expect(await m.checkedInToday(waited)).toBe(false);
    expect(await m.checkedInToday(today)).toBe(true);
  });
  it('one that waited, and nobody knows how long: not said to be today\'s, on the map card either', async () => {
    const who = randomUUID(); await owner.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source, derived_from) VALUES ($1, '\\x00', 'offline_queue', 'queued on device, wait not known')`, [who]);
    const { myDay } = await import('../../src/lib/server/majita-map');
    expect([await m.checkedInToday(who), (await myDay(who)).checkedInToday]).toEqual([false, false]);
    await tap(who, 'now()'); expect([await m.checkedInToday(who), (await myDay(who)).checkedInToday]).toEqual([true, true]);
  });
  it('ten men are a number; one man tapping again is not another man', async () => {
    const men = Array.from({ length: 10 }, () => randomUUID());
    for (const x of men) await tap(x, midnight);
    const n = (await m.menToday())!;
    expect(n).toBeGreaterThanOrEqual(10); expect(n % 5).toBe(0);
    for (let i = 0; i < 20; i++) await tap(men[0], midnight);
    expect(await m.menToday()).toBeLessThan(n + 20); // other test files may add a man meanwhile
    // ten more this minute: not told before the next quarter-hour, whoever asks and however often
    const now = Date.now(), slot = Math.floor(now / 900_000) * 900_000;
    for (let i = 0; i < 10; i++) await tap(randomUUID(), `to_timestamp(${(slot + 1000) / 1000})`);
    expect(await m.menToday(slot + 899_000)).toBeLessThan(n + 10);
    expect(await m.menToday(slot + 900_000)).toBeGreaterThanOrEqual(n + 10);
  });
});
