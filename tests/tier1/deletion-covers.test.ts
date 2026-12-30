import { describe, it, expect, beforeAll } from 'vitest';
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
const PURGED = ['checkins.account_ref', 'crisis_tickets.raised_by', 'expert_questions.asked_by', 'review_items.account_ref'].map((c) => `clinical.${c}`);
/** F362: removed by a function of its own that the deletion job calls: [file, function, the table, the ids it finds them by] */
const FORGOTTEN = [
  ['before-session', 'forgetStarts', 'session_starts', ['man_ref', 'pro_ref']],
  ['handover-note', 'forgetHandovers', 'handover_notes', ['man_ref']],
  ['journal-share', 'forgetJournalShare', 'journal_asks', ['man_ref', 'pro_ref']],
  ['pro-task', 'forgetProTasks', 'pro_tasks', ['man_ref', 'pro_ref']],
  ['session-notes', 'forgetNotes', 'note_asks', ['man_ref']],
  ['session-notes', 'forgetNotes', 'session_notes', ['man_ref']],
  ['supervision', 'forgetFlags', 'supervision_flags', ['flagged_by']],
  ['tool-share', 'forgetToolShares', 'tool_shares', ['man_ref', 'pro_ref']]
] as const;
const GONE = FORGOTTEN.flatMap(([, , t, ids]) => ids.map((c) => `clinical.${t}.${c}`));
const MAY_STAY: Record<string, string> = {
  'clinical.journal_copies.man_ref': 'the copy goes with the ask it answered', 'clinical.journal_copies.pro_ref': 'the copy goes with the ask it answered',
  'clinical.session_starts.booking_ref': 'the row goes with either account', 'clinical.session_notes.booking_ref': 'the note goes with the man', 'clinical.handover_notes.booking_ref': 'the note goes with the man',
  'clinical.session_notes.pro_ref': 'staff: who wrote it; a draft goes with them, a signed note stays for the man it is about', 'clinical.note_asks.pro_ref': 'staff: who was asked',
  'clinical.handover_notes.from_ref': 'staff: who wrote it', 'clinical.handover_notes.to_ref': 'staff: who it was for',
  'clinical.review_items.post_ref': 'the row goes with the man who wrote the post',
  'clinical.care_messages.sender_ref': "his own go with his request; a professional's id stays on what they answered",
  'clinical.crisis_tickets.claimed_by': 'staff: who took the request',
  'clinical.expert_questions.expert_ref': 'staff: who was asked',
  'clinical.review_items.reviewed_by': 'staff: who decided',
  'clinical.alert_outbox.recipient': 'staff: who was alerted',
  'operational.lockdowns.started_by': 'staff: who locked the records', 'operational.lockdown_unlocks.admin_id': 'staff: who unlocked them',
  'operational.staff_holds.account_id': 'staff: whose reads were held', 'operational.staff_holds.released_by': 'staff: who released them',
  'operational.staff_notices.target_ref': 'the post or comment a notice is about; the notice goes with him',
  'operational.plan_backers.plan_ref': 'a plan on his phone; the row goes with him',
  'operational.invites.batch': 'a group of codes made together, not a person; who used one is not kept',
  'operational.weekly_asks.plan_ref': 'a plan on his phone; the row goes with him',
  'analytics.study_answers.research_id': 'F395: his random number; forgetAnswers deletes these rows before his account goes (tests/tier1/study-questions.test.ts)', 'analytics.study_answers.study_id': 'a study, not a man',
  'operational.partner_opens.what': "a partner's listing or a lesson, with a count; never who opened it", 'operational.study_people.research_id': 'his number in one study; the row goes with him',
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
    expect(loose.filter((c) => ![...PURGED, ...GONE].includes(c) && !(c in MAY_STAY)), 'new: remove it in purgeOnce(), link it to accounts, or list why it stays').toEqual([]);
    expect([...PURGED, ...GONE, ...Object.keys(MAY_STAY)].filter((c) => !loose.includes(c)), 'listed, but gone or linked now').toEqual([]);
  });

  it('F381: the page that looks for what was left behind looks in every one of them', async () => {
    const { HIS } = await import('../../src/lib/server/deletion-progress'); expect(HIS.map(([t, c]) => `clinical.${t}.${c}`).sort()).toEqual([...PURGED, ...GONE].sort());
  });

  it('the deletion job removes each clinical one', () => {
    const job = fs.readFileSync('src/lib/server/rights.ts', 'utf8');
    for (const c of PURGED) expect(job).toContain(`DELETE FROM ${c.slice(0, c.lastIndexOf('.'))} WHERE ${c.slice(c.lastIndexOf('.') + 1)} = $1`);
    for (const [file, fn, table, ids] of FORGOTTEN) {
      expect(job, fn).toContain(`await ${fn}(id);`);
      const body = fs.readFileSync(`src/lib/server/${file}.ts`, 'utf8').split(new RegExp(`export (?:const|async function) ${fn}\\b`))[1]?.split('\nexport ')[0] ?? '';
      const sql = body.match(new RegExp(`DELETE FROM clinical\\.${table}\\b[^;]*;`))?.[0] ?? '';
      for (const c of ids) expect(sql, `${fn}: ${table}.${c}`).toContain(c);
    }
  });
});
