import { describe, it, expect, vi } from 'vitest';
import { generate } from 'otplib';
import pg from 'pg';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';

/**
 * L942, worklist row 83: what somebody with a copy of the database would see. Each kind of words that is stored sealed is written through the app's own code, with a
 * marker of its own; then every row of every table is read as the owner, and no marker may be there in plain letters, hex or base64. Where it might be is
 * not decided here, so a writer that also puts the words into another column is found. A mood can't carry a marker (one of a few fixed words): not covered,
 * and the only one: a new sealed column fails here until this test writes it. A phone number and an authenticator's key are looked for as they are.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 dump-sealed SKIPPED: database not configured. Not closable on a skip.');
const mark = (what: string) => `DUMP${what}${randomBytes(9).toString('hex')}`;
/** plain, hex, and the three ways a text can lie in base64 */
const forms = (m: string) => [m, Buffer.from(m).toString('hex'), ...[0, 1, 2].map((n) => Buffer.from('x'.repeat(n) + m).toString('base64').slice(n ? 4 : 0, -8))];

describe.skipIf(!HAVE_DB)('a copy of the database shows only sealed words (Tier 1)', () => {
  it('no kind of sealed words stands anywhere in any table in a form that can be read', async () => {
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    const found = async (needles: string[]) => {
      const { rows } = await owner.query(`SELECT format('%I.%I', table_schema, table_name) AS t FROM information_schema.tables WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog', 'information_schema')`);
      expect(rows.length).toBeGreaterThan(40);
      const at: string[] = [];
      for (const { t } of rows) { const r = await owner.query(`SELECT DISTINCT needle.word AS n FROM ${t} this_row, unnest($1::text[]) needle(word) WHERE strpos(this_row::text, needle.word) > 0`, [needles]); at.push(...r.rows.map((y) => `${t}: ${y.n}`)); }
      return at;
    };
    const id = await import('../../src/lib/server/identity'), at = (p: string) => import(`../../src/lib/server/${p}.ts`);
    const join = async (role: 'member' | 'expert' = 'member') => { const r = await id.signUp({ handle: 'D_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed'); return r.accountId as string; };
    const words = Object.fromEntries(['ticket', 'care', 'reply', 'registration', 'title', 'step', 'tweak', 'fund', 'decision', 'note', 'answer', 'device', 'question', 'advice', 'planTitle', 'planStep', 'planTweak'].map((k) => [k, mark(k)])) as Record<string, string>;
    const COVERED: Record<string, string> = { 'crisis.ticket.content': 'ticket', 'care.message.content': 'care', 'expert.question.content': 'question', 'expert.answer.content': 'advice', 'expert.registration': 'registration', 'auth.totp_secret': 'secret', 'grootman.goal.title': 'title', 'grootman.goal.step': 'step', 'grootman.goal.tweak': 'tweak', 'plan.backer.title': 'planTitle', 'plan.backer.step': 'planStep', 'plan.backer.tweak': 'planTweak', 'fund.request.note': 'fund', 'fund.request.answer': 'decision', 'contact.note.body': 'note', 'contact.note.answer': 'answer', 'staff.alert.device': 'device', 'staff.alert.phone': 'number' };
    const { COLUMNS } = await at('field-reseal'); expect(Object.keys(COVERED).sort(), 'every sealed column but the mood').toEqual(COLUMNS.map((c: { purpose: string }) => c.purpose).filter((p: string) => p !== 'clinical.checkin.mood').sort());
    let ticket = ''; const crew = 'k-' + randomBytes(5).toString('hex');
    try {
      const man = await join(), other = await join(), expert = await join('expert');
      const triage = await at('triage'), care = await at('care'), gm = await at('grootman'), fund = await at('brothers-fund'), contact = await at('contact');
      ticket = (await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe', text: words.ticket })).ticketId; await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [expert]);
      expect(await triage.claimTicket(ticket, expert)).toBe(true);
      expect((await care.postCareMessage({ ticketId: ticket, senderId: man, text: words.care, clientRef: randomUUID() })).ok).toBe(true);
      expect((await care.postCareMessage({ ticketId: ticket, senderId: expert, text: words.reply, clientRef: randomUUID() })).ok).toBe(true);
      expect(await (await at('experts')).saveProfile(expert, { profession: 'Psychologist', years: '3–5', registration: words.registration.slice(0, 40), languages: ['English'] })).toEqual({ ok: true });
      await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, other]);
      const share = await gm.shareGoal(man, { title: words.title, step: words.step, daysShowedUp: 1, consented: true }); expect(share.ok).toBe(true); expect(await gm.suggestTweak(other, share.shareId, words.tweak)).toBe(true);
      expect((await fund.enterMoney(other, 50, randomUUID())).ok).toBe(true); expect(await fund.askFund(man, { what: 'ticket', note: words.fund })).toEqual({ ok: true });
      const asked = (await owner.query('SELECT id FROM operational.fund_requests WHERE asker_id = $1', [man])).rows[0].id; expect(await fund.decideFund(other, asked, { outcome: 'declined', answer: words.decision })).toEqual({ ok: true });
      expect(await contact.sendNote(man, { ref: randomUUID(), topic: 'idea', words: words.note })).toEqual({ ok: true });
      const note = (await owner.query('SELECT id FROM operational.contact_notes WHERE account_id = $1', [man])).rows[0].id; expect(await contact.answerNote(other, note, words.answer)).toBe(true);
      expect(await (await at('staff-push')).addDevice(expert, { subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/' + words.device, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }, userAgent: 'Android' })).toBe('added');
      const ask = await at('ask-expert'), handle = async (a: string) => (await owner.query('SELECT handle FROM operational.accounts WHERE id = $1', [a])).rows[0].handle as string;
      const q = await ask.askExpert({ accountId: man, expertHandle: await handle(expert), text: words.question, consented: true, clientRef: randomUUID() }); expect(q.ok, JSON.stringify(q)).toBe(true);
      expect((await ask.openQuestion({ id: q.id, expertId: expert })).ok).toBe(true); expect(await ask.answerQuestion({ id: q.id, expertId: expert, text: words.advice })).toEqual({ ok: true });
      await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Test crew', '', 'crew', true)`, [crew]);
      await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Test crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
      for (const m of [man, other]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [crew, m]);
      const backers = await at('plan-backers'), plan = await backers.askBrother(man, { ref: randomUUID(), to: await handle(other), title: words.planTitle, step: words.planStep, days: 1 }); expect(plan.ok, JSON.stringify(plan)).toBe(true); expect(await backers.answerAsk(other, plan.id, { as: 'tweak', line: words.planTweak })).toEqual({ ok: true });
      vi.stubEnv('SMS_SENDER', 'winsms'); vi.stubEnv('WINSMS_API_KEY', 'synthetic'); const nine = '7' + String(randomInt(1e8)).padStart(8, '0'); // a made-up number, looked for as it is typed and as it is stored
      try { expect(await (await at('staff-sms')).savePhone(expert, '0' + nine)).toBe(true); } finally { vi.unstubAllEnvs(); }
      const mfa = await at('mfa'), { secret } = mfa.beginEnrolment('synthetic'); expect((await mfa.confirmEnrolment(expert, secret, await generate({ secret }))).ok).toBe(true);
      const raw = [nine, Buffer.from(nine).toString('hex'), Buffer.from('27' + nine).toString('base64').replace(/=+$/, ''), secret, Buffer.from(secret).toString('hex'), Buffer.from(secret).toString('base64').replace(/=+$/, '')];
      expect(await found([...Object.values(words).flatMap(forms), ...raw]), 'a marker stands in the open').toEqual([]);
      // and the search does find one, in every form
      const seen = mark('open'), as = [seen, Buffer.from(seen).toString('hex'), ...[0, 1, 2].map((n) => Buffer.from('ab'.slice(0, n) + seen + 'tail').toString('base64'))];
      for (const text of as) expect(forms(seen).some((f) => text.includes(f)), text).toBe(true);
      await owner.query(`UPDATE operational.contact_notes SET body_enc = convert_to($2, 'UTF8') WHERE id = $1`, [note, seen]); expect(await found(forms(seen)), 'words stored unsealed').toEqual([expect.stringContaining('operational.contact_notes')]);
    } finally { if (ticket) await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticket]); await owner.query('DELETE FROM operational.rooms WHERE id = $1', [crew]); await owner.end(); }
  }, 60_000);
});
