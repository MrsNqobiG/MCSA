import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { letters } from '../e2e/made-up';
import { LETTER } from '../helpers/made-up-letter';

/** F480 to F483 — work that would wait for somebody who left, or for somebody nobody told. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 left-with-nobody SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('nothing waits for somebody who left or was not told (Tier 1)', () => {
  let db: pg.Client; const tag = letters();
  const admin = async (role = 'admin') => { const handle = `ln_${tag}_${letters()}`; return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const told = async (who: { accountId: string }) => (await (await import('../../src/lib/server/notifications')).listNotifications(who.accountId)).map((x) => x.why);
  beforeAll(async () => { db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.query('DELETE FROM operational.studies WHERE title LIKE $1', [`%${tag}`]); await db.query('DELETE FROM operational.events WHERE title LIKE $1', [`%${tag}`]); await db.query('DELETE FROM operational.partners WHERE name LIKE $1', [`%${tag}`]); await db.end(); }; });

  it('F480: a data request an ex-admin had taken is nobody\'s while it is open; a closed one keeps who did it', async () => {
    const R = await import('../../src/lib/server/rights-requests'), rr = await import('../../src/lib/server/role-removal'), [gone, stays] = [await admin(), await admin()];
    const make = async () => { const r = await R.openRequest(gone, 'copy', 'letter', R.today()); if (!r.ok) throw new Error('not written down'); expect(await R.takeRequest(gone, r.id)).toBe('ok'); return r.id; }, open = await make(), closed = await make();
    expect(await R.closeRequest(gone, closed, 'done', 'synthetic')).toBe('ok'); expect((await R.request(stays, open))!.it.taken).toBe(gone.handle);
    expect(await rr.takeRoleAway(stays, gone.accountId, 'admin', 'synthetic')).toEqual({ ok: true });
    expect((await R.request(stays, open))!.it.taken).toBeNull(); expect((await R.requests(stays)).find((x) => x.id === open)!.taken).toBeNull(); expect((await R.request(stays, closed))!.it.taken).toBe(gone.handle);
    expect(await R.takeRequest(stays, open)).toBe('ok'); expect((await R.request(stays, open))!.it.taken).toBe(stays.handle);
    await R.closeRequest(stays, open, 'done', 'synthetic');
  });

  it('F481: who is given a part in an incident is told and led to it, not who takes it himself; opened again, the others are told', async () => {
    const I = await import('../../src/lib/server/incidents'), { hrefFor } = await import('../../src/lib/server/notifications'), [a, b] = [await admin(), await admin()];
    const r = await I.openIncident(a, 'synthetic', new Date(Date.now() - 60_000)); if (!r.ok) throw new Error(r.reason); await expect.poll(() => told(b)).toEqual(['incidentOpened']);
    expect(await I.giveRole(a, r.id, 'ops', b.handle)).toBe('ok'); await expect.poll(() => told(b)).toContain('incidentYours'); expect(hrefFor('incidentYours', r.id)).toBe(`/admin/incidents?id=${r.id}`);
    expect(await I.giveRole(a, r.id, 'lead', a.handle)).toBe('ok'); await I.sayData(a, r.id, false); expect(await I.closeIncident(a, r.id, 'tests/x.test.ts')).toBe('ok');
    expect(await I.reopenIncident(b, r.id, 'it came back')).toBe('ok'); await expect.poll(() => told(a)).toContain('incidentOpened'); expect(await told(a)).not.toContain('incidentYours');
    expect(await I.closeIncident(a, r.id, 'tests/x.test.ts')).toBe('ok');
  });

  it('F482: a study counts as waiting for a second admin once it has everything, and who wrote it down hears that it opened', async () => {
    const T = await import('../../src/lib/server/studies'), L = await import('../../src/lib/server/study-letter'), { hrefFor } = await import('../../src/lib/server/notifications'), [a, b] = [await admin(), await admin()], before = await T.studiesReady();
    const s = await T.startStudy(a, 'B', `Synthetic ${tag}`); if (!s.ok) throw new Error(s.reason); expect(await L.putLetter(a, s.id, LETTER)).toEqual({ ok: true }); expect(await T.studiesReady(), 'the words are missing').toBe(before);
    expect(await T.saveStudy(a, s.id, 1, { title: `Synthetic ${tag}`, about: 'x', collects: 'x', ethicsBy: 'Made-up committee', ethicsRef: 'X' })).toEqual({ ok: true }); expect(await T.studiesReady()).toBe(before + 1);
    await L.openLetter(b, s.id); expect(await T.openStudy(b, s.id, 2, 'I read it.')).toEqual({ ok: true }); expect(await T.studiesReady()).toBe(before);
    await expect.poll(() => told(a)).toEqual(['studyOpened']); expect(await told(b)).toEqual([]); expect(hrefFor('studyOpened', s.id)).toBe(`/admin/studies/${s.id}`);
  });

  it('F483: an event whose partner is off the list, or gone, waits for an admin until it is called off', async () => {
    const E = await import('../../src/lib/server/events'), P = await import('../../src/lib/server/partners'), a = await admin(), man = await admin('member'), before = await E.eventsAlone();
    const partner = async (who: string | null) => (await db.query(`INSERT INTO operational.partners (name, kind, offer, cost, province, languages, status, account_id, checked_who, note, decided_at, agreed_at, trained_at) VALUES ($1, 'fitness', 'We walk.', 'Free', 'Gauteng', '{English}', 'live', $2, 'We met.', 'A note.', now(), now(), now()) RETURNING id`, [`${letters()} ${tag}`, who])).rows[0].id as string;
    const event = (p: string | null) => E.postEvent(a, { kind: 'walk', title: `Walk ${tag}`, about: 'An easy walk together.', host: 'MCSA team', province: null, place: null, partner: p, tickets: null, from: new Date(Date.now() + 3_600_000), to: new Date(Date.now() + 7_200_000) });
    const [p1, p2] = [await partner(null), await partner(man.accountId)], [e1, e2, own] = [await event(p1), await event(p2), await event(null)], alone = async (id: string) => (await E.staffEvents('admin')).find((e) => e.id === id)!.alone;
    expect(await E.eventsAlone()).toBe(before); expect([await alone(e1), await alone(own)]).toEqual([false, false]);
    expect(await P.stop(a, p1, 'Synthetic.')).toEqual({ ok: true }); expect(await E.eventsAlone()).toBe(before + 1); expect(await alone(e1)).toBe(true);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [man.accountId]); expect(await E.eventsAlone(), 'his account is gone, and his listing with it').toBe(before + 2); expect(await alone(e2)).toBe(true);
    for (const id of [e1, e2]) expect(await E.callOffEvent(a, id, 'No partner.')).toBe(true); expect(await E.eventsAlone()).toBe(before);
  });

  it('F492: the other admins hear once what nobody has now, in counts and without a name; nothing left, no notice', async () => {
    const R = await import('../../src/lib/server/rights-requests'), I = await import('../../src/lib/server/incidents'), rr = await import('../../src/lib/server/role-removal'), W = await import('../../src/lib/server/work-left'), { listNotifications } = await import('../../src/lib/server/notifications');
    const [gone, idle, by, other] = [await admin(), await admin(), await admin(), await admin()], room = 'c-' + (await db.query(`SELECT left(md5($1), 10) AS x`, [tag])).rows[0].x, crew = 'k-' + room.slice(2);
    const req = await R.openRequest(gone, 'copy', 'letter', R.today()), inc = await I.openIncident(gone, 'synthetic', new Date()); if (!req.ok || !inc.ok) throw new Error('not made'); await R.takeRequest(gone, req.id);
    try {
      await db.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, put_by) SELECT $1, 'moderator', now() + (i || ' days')::interval, now() + (i || ' days 4 hours')::interval, $1 FROM generate_series(1, 2) i`, [gone.accountId]);
      await db.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier, held_by, community) VALUES ($1, $2, 'x', false, false, 'open', $3, true)`, [room, 'Secret name ' + tag, gone.accountId]);
      await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute, held_by) VALUES ($1, $2, 'fatherhood', 'English', 'Evening', 'open', translate(upper(left(md5($1), 8)), '01', 'YZ'), 't', 0, 960, $3)`, [crew, 'Secret crew', gone.accountId]);
      const before = await W.roomsAlone(), lines = async (who: { accountId: string }) => (await listNotifications(who.accountId)).filter((x) => x.why === 'workLeft');
      for (const g of [idle, gone]) expect(await rr.takeRoleAway(by, g.accountId, 'admin', 'synthetic')).toEqual({ ok: true });
      for (const a of [by, other]) await expect.poll(async () => (await lines(a)).map((x) => [x.text, x.href])).toEqual([["Somebody left the team, and nobody has these now: 1 open incident, 1 data request, 2 planned shifts, 1 Fireside, 1 crew. The team's front page leads to each one.", '/admin']]);
      expect(await lines(gone)).toEqual([]); expect(await W.roomsAlone()).toBe(before + 2); // and the front page counts them until somebody takes them
    } finally { await db.query('DELETE FROM operational.crews WHERE id = $1', [crew]); await db.query('DELETE FROM operational.rooms WHERE id = $1', [room]); await db.query('DELETE FROM operational.incidents WHERE id = $1', [inc.id]); await db.query('DELETE FROM operational.rights_requests WHERE id = $1', [req.id]); }
  });
});
