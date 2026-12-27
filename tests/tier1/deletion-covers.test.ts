import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import pg from 'pg';

/**
 * L815: deleting an account must reach every place that can point to him, also in a table somebody adds next month.
 * Every id column in the database is one of three: a real link that goes with him (or is emptied), a clinical column the
 * deletion job removes itself, or listed here with the reason it may stay. A new one that is none of these fails.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 deletion-covers SKIPPED: database not configured. Not closable on a skip.');

/** removed by the deletion job itself: the clinical store has no link to the accounts */
const PURGED = ['checkins.account_ref', 'expert_questions.asked_by', 'review_items.account_ref', 'worries.about_ref', 'worry_reports.raised_by'].map((c) => `clinical.${c}`);
/** his requests for help: one that still waits stays, without him (delete-keeps-help.test.ts); the rest go. Done by the last test here, on real rows */
const HIS_REQUESTS = 'clinical.crisis_tickets.raised_by';
const MAY_STAY: Record<string, string> = {
  'clinical.review_items.post_ref': 'the row goes with the man who wrote the post',
  'clinical.care_messages.sender_ref': "his own go with his request; a professional's id stays on what they answered",
  'clinical.crisis_tickets.claimed_by': 'staff: who took the request',
  'clinical.expert_questions.expert_ref': 'staff: who was asked',
  'clinical.review_items.reviewed_by': 'staff: who decided',
  'clinical.alert_outbox.recipient': 'staff: who was alerted',
  'clinical.ticket_notes.by_ref': 'staff: who wrote the note', 'clinical.ticket_notes.to_ref': 'staff: who was asked to take the request over',
  'clinical.worries.claimed_by': 'staff: who holds the worry; one who leaves gives it back (F311)', 'clinical.worries.told_to': 'staff: whose phones were told',
  'clinical.worries.ask_id': 'its own number for one question, not a person; the row goes with the man it is about', 'clinical.worries.ticket_id': 'the request his yes opened; the row goes with the man it is about',
  'clinical.review_items.ticket_ref': 'the request opened from his post; the row goes with him, so a request that stays can not be traced back to it',
  'operational.ended_shares.owner_id': 'his own title of what he shared; a trigger removes it with the account (0182), in the last test here',
  'operational.ended_shares.plan_ref': 'a plan on his phone; the row goes with him',
  'operational.lockdowns.started_by': 'staff: who locked the records', 'operational.lockdown_unlocks.admin_id': 'staff: who unlocked them',
  'operational.staff_holds.account_id': 'staff: whose reads were held', 'operational.staff_holds.released_by': 'staff: who released them',
  'operational.staff_notices.target_ref': 'the post or comment a notice is about; the notice goes with him',
  'operational.plan_backers.plan_ref': 'a plan on his phone; the row goes with him',
  'operational.ended_shares.owner_id': 'the man who shared: no link on purpose (0182), a trigger removes the row with his account; tried in share-ended.test.ts (L966)',
  'operational.ended_shares.plan_ref': 'a plan on the phone of the man who shared; the row goes with him, and never names who he shared it with (L966)',
  'operational.staff_alert_devices.last_token': 'one alert, not a person'
};

describe.skipIf(!HAVE_DB)('an account that is deleted is gone from everywhere (Tier 1, L815)', () => {
  let cols: { name: string; links: string[] }[] = [];
  beforeAll(async () => {
    const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cols = (await owner.query(
      `SELECT n.nspname || '.' || t.relname || '.' || a.attname AS name,
              ARRAY(SELECT c.confdeltype::text || ' ' || c.confrelid::regclass::text FROM pg_constraint c WHERE c.contype = 'f' AND c.conrelid = t.oid AND a.attnum = ANY (c.conkey)) AS links
         FROM pg_attribute a JOIN pg_class t ON t.oid = a.attrelid AND t.relkind IN ('r', 'p') JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname IN ('operational', 'clinical', 'analytics', 'channel', 'monitor') AND a.attnum > 0 AND NOT a.attisdropped
          AND a.atttypid IN ('uuid'::regtype, 'uuid[]'::regtype) AND a.attname NOT IN ('id', 'client_ref') ORDER BY 1`)).rows;
    await owner.end();
  });

  it('every link to an account goes with him or is emptied; none stops the deletion', () => {
    const toHim = cols.filter((c) => c.links.some((l) => l.endsWith(' operational.accounts')));
    expect(toHim.length).toBeGreaterThan(50);
    expect(toHim.filter((c) => !c.links.every((l) => /^[cn] /.test(l))).map((c) => c.name)).toEqual([]);
  });

  it('every other id is removed by the deletion job or listed with a reason, and no reason is left over', () => {
    const loose = cols.filter((c) => !c.links.length).map((c) => c.name);
    expect(loose.filter((c) => !PURGED.includes(c) && c !== HIS_REQUESTS && !(c in MAY_STAY)), 'new: remove it in purgeOnce(), link it to accounts, or list why it stays').toEqual([]);
    expect([...PURGED, HIS_REQUESTS, ...Object.keys(MAY_STAY)].filter((c) => !loose.includes(c)), 'listed, but gone or linked now').toEqual([]);
  });

  it('the deletion job removes each clinical one', () => {
    const job = fs.readFileSync('src/lib/server/rights.ts', 'utf8');
    for (const c of PURGED) expect(job).toContain(`DELETE FROM ${c.slice(0, c.lastIndexOf('.'))} WHERE ${c.slice(c.lastIndexOf('.') + 1)} = $1`);
  });

  /** every table outside the audit log with this id anywhere in a row */
  const holding = async (db: pg.Client, id: string) => {
    const tables = (await db.query(`SELECT quote_ident(table_schema) || '.' || quote_ident(table_name) AS t FROM information_schema.tables WHERE table_schema IN ('operational', 'clinical', 'analytics', 'channel', 'monitor') AND table_type = 'BASE TABLE' ORDER BY 1`)).rows.map((r) => r.t as string), found: string[] = [];
    for (const t of tables) if ((await db.query(`SELECT 1 FROM ${t} x WHERE to_jsonb(x)::text LIKE '%' || $1 || '%' LIMIT 1`, [id])).rowCount) found.push(t);
    return found;
  };
  const account = async (db: pg.Client, role = 'member') => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['dc_' + randomBytes(5).toString('hex'), role, role === 'expert' ? 'verified' : 'none'])).rows[0].id as string;
  const gone = async (id: string) => { const rights = await import('../../src/lib/server/rights'); await rights.requestDeletion(id); expect((await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * 86_400_000))).purged).toContain(id); };
  const withDb = async (f: (db: pg.Client) => Promise<void>) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { await f(db); } finally { await db.end(); } };
  const worry = async (db: pg.Client, about: string, by: string | null, ticket: string | null) => { const id = randomUUID(); await db.query(`INSERT INTO clinical.worries (id, about_ref, claimed_by, claimed_at, claimed_until, ask_id, asked_at, answer, answered_at, ticket_id) VALUES ($1, $2, $3, CASE WHEN $3::uuid IS NOT NULL THEN now() END, CASE WHEN $3::uuid IS NOT NULL THEN now() + interval '1 day' END, gen_random_uuid(), now(), CASE WHEN $4::uuid IS NOT NULL THEN 'yes' END, CASE WHEN $4::uuid IS NOT NULL THEN now() END, $4)`, [id, about, by, ticket]); return id; };

  it('on real rows: his id is nowhere after it; the request that still waits stays, and nothing leads from him to it; what he told us about another man stays, without him', () => withDb(async (db) => {
    const triage = await import('../../src/lib/server/triage'), [he, other, pro] = [await account(db), await account(db), await account(db, 'expert')];
    const ask = async () => (await triage.raiseTicket({ raisedBy: he, source: 'help', hint: 'not_safe' })).ticketId, waits = await ask(), done = await ask(); // the second joins the first if that is the rule
    const mine = [...new Set([waits, done])];
    await db.query(`INSERT INTO clinical.checkins (account_ref, mood_enc) VALUES ($1, '\\x00')`, [he]);
    await db.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES (gen_random_uuid(), $1, $2, 'psychologist', '\\x00')`, [he, pro]);
    await db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, ticket_ref) VALUES (gen_random_uuid(), $1, 'distress', '{}', 'v0', $2)`, [he, waits]);
    const about = await worry(db, he, pro, waits), his = await worry(db, other, null, null);
    for (const [w, by] of [[about, other], [his, he], [his, pro]]) await db.query(`INSERT INTO clinical.worry_reports (id, worry_id, raised_by, sent_as) VALUES (gen_random_uuid(), $1, $2, 'brother')`, [w, by]);
    await db.query(`INSERT INTO operational.ended_shares (id, owner_id, kind, plan_ref, title_enc, captured_at, derived_from) VALUES (gen_random_uuid(), $1, 'plan', gen_random_uuid(), '\\x00', now(), 'plan_backers')`, [he]);
    expect((await holding(db, he)).length).toBeGreaterThan(7);
    await gone(he);
    expect(await holding(db, he)).toEqual([]);
    for (const t of mine) { expect((await db.query('SELECT raised_by, status FROM clinical.crisis_tickets WHERE id = $1', [t])).rows).toMatchObject([{ raised_by: null }]); expect((await holding(db, t)).filter((x) => /worr|review_items/.test(x))).toEqual([]); }
    expect((await db.query('SELECT raised_by FROM clinical.worry_reports WHERE worry_id = $1', [his])).rows).toEqual([{ raised_by: pro }]); expect((await db.query('SELECT closed_at FROM clinical.worries WHERE id = $1', [his])).rows).toEqual([{ closed_at: null }]);
  }));

  it('a professional who goes: the worry he held is back with the team; his id stays only where the list above says a member of staff may', () => withDb(async (db) => {
    const triage = await import('../../src/lib/server/triage'), [pro, next, man] = [await account(db, 'expert'), await account(db, 'expert'), await account(db)];
    const { ticketId } = await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe' }), w = await worry(db, man, pro, null);
    await db.query(`UPDATE clinical.worries SET told_to = ARRAY[$2::uuid] WHERE id = $1`, [w, next]);
    await db.query(`INSERT INTO clinical.ticket_notes (id, ticket_id, kind, by_ref, to_ref, note_enc) VALUES (gen_random_uuid(), $1, 'handover', $2, $3, '\\x00')`, [ticketId, pro, next]);
    await gone(pro);
    expect((await db.query('SELECT claimed_by, closed_at FROM clinical.worries WHERE id = $1', [w])).rows).toEqual([{ claimed_by: null, closed_at: null }]);
    const may = new Set(Object.entries(MAY_STAY).filter(([, why]) => why.startsWith('staff')).map(([c]) => c.slice(0, c.lastIndexOf('.'))));
    expect((await holding(db, pro)).filter((t) => !may.has(t) && t !== 'clinical.ticket_events'), 'ticket_events: who did what with a request, staff only').toEqual([]);
    expect(await holding(db, pro)).toContain('clinical.ticket_notes');
  }));
});
