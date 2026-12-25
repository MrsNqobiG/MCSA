import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F241 (GM-26) — one press asks the team to talk: once, only for a grootman, with nothing about his man, and the coordinator sees him first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 grootman-heavy SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('after a hard moment (Tier 1)', () => {
  let G: typeof import('../../src/lib/server/grootman-support'), C: typeof import('../../src/lib/server/contact'), db: pg.Client, admin: { accountId: string; role: string }, groot: { id: string; h: string }, man: typeof groot;
  const person = async (role = 'member') => { const h = 'gh_' + randomBytes(4).toString('hex'); return { h, id: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [h, role])).rows[0].id as string }; };
  beforeAll(async () => {
    G = await import('../../src/lib/server/grootman-support'); C = await import('../../src/lib/server/contact'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); admin = { accountId: (await person('admin')).id, role: 'admin' }; groot = await person(); man = await person();
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man.id, groot.id]); return async () => { await db.end(); };
  });
  const open = async (id: string) => (await C.myNotes(id)).filter((n) => !n.answer);

  it('a man who is nobody\'s grootman sends nothing', async () => { expect(await G.askTalk(man.id, randomUUID())).toBe('not_grootman'); expect(await open(man.id)).toEqual([]); });
  it('one ask however often he presses; it names no man; answered, he can ask again', async () => {
    expect(await G.talkAsked(groot.id)).toBeNull(); const ref = randomUUID(); expect(await Promise.all([G.askTalk(groot.id, ref), G.askTalk(groot.id, ref)])).toEqual(['ok', 'ok']); expect(await G.askTalk(groot.id, randomUUID())).toBe('ok');
    const n = await open(groot.id); expect(n).toHaveLength(1); expect(n[0]).toMatchObject({ topic: 'grootman', words: G.TALK }); expect(await G.talkAsked(groot.id)).toBe(n[0].at); expect((await C.contactDesk(admin)).find((x) => x.id === n[0].id)?.from).toBe(groot.h);
    const list = await G.supportList(admin); expect(list.find((x) => x.grootman === groot.h)?.asked).toBe(true); expect(list.findIndex((x) => !x.asked)).not.toBe(0);
    expect(await C.answerNote(admin.accountId, n[0].id, 'synthetic: tonight?')).toBe(true); expect(await G.talkAsked(groot.id)).toBeNull(); expect((await G.supportList(admin)).find((x) => x.grootman === groot.h)?.asked).toBe(false); expect(await G.askTalk(groot.id, randomUUID())).toBe('ok'); expect(await open(groot.id)).toHaveLength(1);
  });
  it('he takes it back, and nobody sees it any more', async () => { const [n] = await open(groot.id); expect(await C.deleteNote(groot.id, { id: n.id })).toBe(true); expect(await G.talkAsked(groot.id)).toBeNull(); expect((await C.contactDesk(admin)).some((x) => x.from === groot.h)).toBe(false); });
});
