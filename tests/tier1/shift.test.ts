import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** MD-18 (L1151): a note to the next moderator holds no man's name or contact, and is gone once read. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 shift SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('shift handover (Tier 1)', () => {
  let shift: typeof import('../../src/lib/server/shift'), id: typeof import('../../src/lib/server/identity'), owner: pg.Pool;
  beforeAll(async () => {
    shift = await import('../../src/lib/server/shift'); id = await import('../../src/lib/server/identity'); owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await owner.query('DELETE FROM operational.shift_notes'); return async () => { await owner.query('DELETE FROM operational.shift_notes'); await owner.end(); };
  });
  const person = async (role = 'moderator') => {
    const handle = 'Sh_' + randomBytes(10).toString('hex').replace(/[0-9]/g, 'x').slice(0, 10), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    const accountId = (r as { accountId: string }).accountId; await owner.query(`UPDATE operational.accounts SET role = $2 WHERE id = $1`, [accountId, role]); return { accountId, role, handle };
  };
  it('refuses a name, a contact, nothing and too much; keeps the rest', async () => {
    const a = await person(), man = await person('member');
    for (const [text, reason] of [['  ', 'empty'], ['x'.repeat(501), 'long'], ['ring 5555555555', 'contact'], ['me@example.test', 'contact'], [`Watch ${man.handle}.`, 'name'], [`ask @${man.handle.toUpperCase()}`, 'name']] as const)
      expect(await shift.leaveNote(a, text), text.slice(0, 30)).toMatchObject({ ok: false, reason });
    expect(await shift.shiftNotes(a)).toEqual([]);
    expect(await shift.leaveNote(a, ' Two reports in Money look alike.\r\nRead them together. ')).toEqual({ ok: true });
    expect(await shift.shiftNotes(a)).toMatchObject([{ body: 'Two reports in Money look alike.\nRead them together.', mine: true }]);
  });
  it('another moderator sees it, and reading it deletes it; the writer can take one back', async () => {
    const a = await person(), b = await person(); await shift.leaveNote(a, 'Quiet night.');
    const [n] = (await shift.shiftNotes(b)).filter((x) => x.body === 'Quiet night.'); expect(n.mine).toBe(false);
    const before = await shift.notesToRead(b); expect(await shift.notesToRead(a)).toBe(before - 1);
    expect(await shift.clearNote(b, 'nope')).toBeNull(); expect(await shift.clearNote(b, n.id)).toBe('read'); expect(await shift.clearNote(b, n.id)).toBeNull();
    expect((await owner.query(`SELECT 1 FROM operational.shift_notes WHERE id = $1`, [n.id])).rowCount).toBe(0);
    await shift.leaveNote(a, 'Never mind.'); const [m] = (await shift.shiftNotes(a)).filter((x) => x.mine); expect(await shift.clearNote(a, m.id)).toBe('taken_back');
    expect(await shift.stillWaiting(a)).toMatchObject({ reports: expect.any(Number), rallies: expect.any(Number), requests: expect.any(Number), open: [] });
  });
});
