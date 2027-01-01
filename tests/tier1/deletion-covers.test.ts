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
const MAY_STAY: Record<string, string> = {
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
    expect(loose.filter((c) => !PURGED.includes(c) && !(c in MAY_STAY)), 'new: remove it in purgeOnce(), link it to accounts, or list why it stays').toEqual([]);
    expect([...PURGED, ...Object.keys(MAY_STAY)].filter((c) => !loose.includes(c)), 'listed, but gone or linked now').toEqual([]);
  });

  it('the deletion job removes each clinical one', () => {
    const job = fs.readFileSync('src/lib/server/rights.ts', 'utf8');
    for (const c of PURGED) expect(job).toContain(`DELETE FROM ${c.slice(0, c.lastIndexOf('.'))} WHERE ${c.slice(c.lastIndexOf('.') + 1)} = $1`);
  });
});
