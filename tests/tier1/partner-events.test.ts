import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F423 (N122, N12) — an event a community partner runs: on his page while he is listed, his name never copied, gone with his listing. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 partner events SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a partner\'s events', () => {
  let ev: typeof import('../../src/lib/server/events'), db: pg.Client, admin: { accountId: string; role: string };
  const HOUR = 3_600_000, made = (over = {}) => ({ kind: 'talk' as const, title: 'Talk ' + randomBytes(3).toString('hex'), about: 'A talk about walking for your back.', host: 'MCSA team', province: null, place: null, tickets: null, from: new Date(Date.now() + HOUR), to: new Date(Date.now() + 2 * HOUR), ...over });
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['pe_' + randomBytes(4).toString('hex'), role])).rows[0].id as string;
  const partner = async (name: string, status = 'live', who: string | null = null) => (await db.query(`INSERT INTO operational.partners (name, kind, offer, cost, province, languages, status, account_id, checked_who, note, decided_at, agreed_at, trained_at) VALUES ($1, 'fitness', 'We walk.', 'Free', 'Gauteng', '{English}', $2, $3, 'We met.', 'A note.', now(), now(), now()) RETURNING id`, [name, status, who])).rows[0].id as string;
  beforeAll(async () => {
    ev = await import('../../src/lib/server/events'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); admin = { accountId: await account('admin'), role: 'admin' };
    return async () => { await db.query('DELETE FROM operational.events WHERE posted_by = $1', [admin.accountId]); await db.query(`DELETE FROM operational.partners WHERE name LIKE 'Synthetic pe %'`); await db.end(); };
  });

  it('his name shows while he is listed, it is never copied to the event, and only what is still on and to come is on his page', async () => {
    const name = 'Synthetic pe walkers', p = await partner(name), id = await ev.postEvent(admin, made({ partner: p })), off = await ev.postEvent(admin, made({ partner: p })), old = await ev.postEvent(admin, made({ partner: p, from: new Date(Date.now() - 3 * HOUR), to: new Date(Date.now() - HOUR) })), other = await ev.postEvent(admin, made());
    await ev.callOffEvent(admin, off, 'Heavy rain.');
    expect((await ev.partnerEvents(p)).map((e) => e.id)).toEqual([id]); expect([old, other]).toHaveLength(2);
    expect(await ev.oneEvent(null, id)).toMatchObject({ host: name, partner: { id: p } }); expect((await ev.oneEvent(null, other))!.partner).toBeNull();
    expect(JSON.stringify((await db.query('SELECT * FROM operational.events WHERE id = $1', [id])).rows)).not.toContain(name);
    await db.query(`UPDATE operational.partners SET status = 'off' WHERE id = $1`, [p]);
    expect(await ev.oneEvent(null, id), 'off the list: no name and no link, and he is still not a health professional').toMatchObject({ host: 'A community partner', partner: { id: null } });
    expect((await ev.staffEvents('admin')).find((e) => e.id === id)!.partner).toEqual({ id: null });
  });

  it('a partner who is not on the list can\'t be picked', async () => {
    for (const s of ['draft', 'off']) await expect(ev.postEvent(admin, made({ partner: await partner('Synthetic pe ' + s, s) }))).rejects.toThrow('partner_gone');
    await expect(ev.postEvent(admin, made({ partner: admin.accountId }))).rejects.toThrow('partner_gone');
  });

  it('when his account goes, the event stays for the men who are coming, with nothing of him on it', async () => {
    const who = await account('member'), name = 'Synthetic pe goes', p = await partner(name, 'live', who), id = await ev.postEvent(admin, made({ partner: p })); expect((await ev.oneEvent(null, id))!.host).toBe(name);
    expect(JSON.stringify(await (await import('../../src/lib/server/partners')).partnerExport(who)), 'in his own copy of his data').toContain((await ev.oneEvent(null, id))!.title);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [who]); expect(await ev.oneEvent(null, id)).toMatchObject({ host: 'A community partner', partner: null });
  });
});
