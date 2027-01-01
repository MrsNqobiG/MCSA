import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L805 (s23): "This is everything Men's Conference SA holds about this handle". The file left out the reports he made, his
 * lessons, the rallies he asked for and his notifications. The first test asks the DATABASE which tables point at a man,
 * so a table added later fails here until someone puts it in his file or writes down why it is not.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 export-complete SKIPPED: database not configured. Not closable on a skip.');

/** table → the part of the file it is in */
const IN_FILE: Record<string, string> = {
  consent_records: 'consentHistory', profiles: 'profile', room_members: 'rooms', room_prefs: 'roomSettings', posts: 'posts', post_edits: 'postEdits',
  reactions: 'reactions', post_stickers: 'stickers', saved_posts: 'saved', win_tries: 'winsTried', helpful_marks: 'answersMarkedHelpful',
  show_up_days: 'daysShowedUp', milestones: 'milestones', shoutouts: 'shoutouts', welcome_cards: 'welcomeCard', welcome_says: 'welcomes',
  staff_notices: 'staffNotices', second_looks: 'staffNotices', fireside_requests: 'firesideRequests', reports: 'reportsYouMade', notifications: 'notifications',
  lesson_progress: 'lessons', rally_requests: 'ralliesYouAskedFor', bookings: 'timeYouBooked', booking_ratings: 'timeYouBooked', asked_once: 'questionsAskedOnce',
  crew_members: 'crews', crew_waits: 'crews', crew_goal_ticks: 'crews', crew_nudges: 'crews', crew_huddle_passes: 'crews', crew_huddle_presence: 'crews', crew_award_picks: 'crews', crew_awards: 'crews',
  man_power: 'manPower', man_power_earned: 'manPower', challenge_parts: 'challenges', challenge_hidden: 'challenges',
  plan_backers: 'planCosigns', fund_requests: 'brothersFund', contact_notes: 'whatYouWroteToTheTeam', talk_requests: 'talkRequests', mentorship: 'grootman', goal_shares: 'grootman',
  dm_messages: 'messagesYouWrote', dm_threads: 'messagesYouWrote', dm_edits: 'messagesBeforeEdits', dm_removed: 'conversationsRemoved', dm_blocks: 'menYouBlocked', mutes: 'menYouMuted', message_settings: 'readReceipts',
  expert_profiles: 'expertFile', expert_credentials: 'expertFile', verification_decisions: 'expertFile', staff_alert_devices: 'staffAlerts', staff_alert_phones: 'staffAlerts',
  recovery_codes: 'signIn', webauthn_credentials: 'signIn', on_call: 'staffDuty', staff_holds: 'staffDuty',
  'clinical.checkins': 'checkIns', 'clinical.crisis_tickets': 'helpRequests', 'clinical.care_messages': 'careMessages', 'clinical.expert_questions': 'expertQuestions', 'clinical.review_items': 'postsShownToAReviewer'
};
/** table → why it is not in the file */
const NOT_IN_FILE: Record<string, string> = {
  sessions: 'the keys to his open sign-ins: anyone with the file could use them',
  webauthn_challenges: 'a one-time question that lasts five minutes',
  shoutout_sends: 'the same shoutouts again, kept only to count how many he sent today',
  rating_groups: 'five or more men\'s ratings of a professional added up: no man can be told apart',
  lockdowns: 'when all staff reading was stopped: about the service, not about one person',
  lockdown_unlocks: 'which admins agreed to open it again: about the service',
  'clinical.alert_outbox': 'which on-call professional was alerted about a help request: about the request'
};
/** the same → the words of the notice that tell him so */
const NAMED_AS: Record<string, string> = { sessions: 'the keys to your open sign-ins', 'clinical.alert_outbox': 'which professionals were alerted' };
/** nothing to tell him: about the service, or the same facts again, or gone within minutes */
const NOT_HIS = ['webauthn_challenges', 'shoutout_sends', 'rating_groups', 'lockdowns', 'lockdown_unlocks'];
/** a link that is emptied when he goes (SET NULL), column by column → the part of the file it is in */
const EMPTIED_IN_FILE: Record<string, string> = {
  'crews.requested_by': 'crews', 'crew_goals.set_by': 'crews', 'crew_huddles.opener_id': 'crews', 'crew_huddles.closed_by': 'crews',
  'fireside_challenges.sent_by': 'challenges', 'fireside_challenges.accepted_by': 'challenges'
};
/** the same → why it is not in the file */
const STAFF_WORK = 'work done as staff, about the service or another man; the audit log lines are in the file';
const EMPTIED_NOT_IN_FILE: Record<string, string> = Object.fromEntries([
  'rooms.held_by', 'posts.rally_decided_by', 'posts.reviewed_by', 'reports.decided_by', 'verification_decisions.decided_by', 'ai_suggestions.requested_by', 'fireside_requests.decided_by',
  'room_rules.updated_by', 'room_pins.pinned_by', 'fireside_rituals.updated_by', 'fireside_ritual_opens.opened_by', 'staff_notices.decided_by', 'second_looks.decided_by', 'crews.held_by',
  'crew_award_names.decided_by', 'fund_requests.decided_by', 'fund_money.entered_by', 'contact_notes.answered_by'
].map((c) => [c, STAFF_WORK]));

describe.skipIf(!HAVE_DB)('his file holds everything (L805, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    rights = await import('../../src/lib/server/rights');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await owner.end(); };
  });
  const man = async () => {
    const handle = 'ec_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return { handle, accountId: r.accountId };
  };

  it('every table that points at a man is in his file, or says why not', async () => {
    const linked = (await owner.query(
      `SELECT DISTINCT t.relname AS name FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE c.contype = 'f' AND c.confrelid = 'operational.accounts'::regclass AND c.confdeltype = 'c' AND n.nspname = 'operational'`)).rows.map((r) => r.name as string);
    // no link in the database to follow: columns of ids that hold a person
    const loose = (await owner.query(
      `SELECT DISTINCT CASE n.nspname WHEN 'operational' THEN t.relname ELSE n.nspname || '.' || t.relname END AS name
         FROM pg_attribute a JOIN pg_class t ON t.oid = a.attrelid JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE t.relkind = 'r' AND n.nspname IN ('operational', 'clinical') AND a.attnum > 0 AND NOT a.attisdropped AND a.atttypid = 'uuid'::regtype
          AND a.attname ~ '(account|_by$|admin|recipient|sender|expert_ref)'
          AND NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.contype = 'f' AND c.conrelid = t.oid AND a.attnum = ANY(c.conkey))`)).rows.map((r) => r.name as string);
    expect(linked.length).toBeGreaterThan(50);
    expect(loose).toEqual(expect.arrayContaining(['clinical.checkins', 'clinical.crisis_tickets', 'staff_holds']));
    const known = new Set([...Object.keys(IN_FILE), ...Object.keys(NOT_IN_FILE)]), found = new Set([...linked, ...loose]);
    expect([...found].filter((t) => !known.has(t)).sort(), 'in the database, but not in his file and no reason given').toEqual([]);
    expect([...known].filter((t) => !found.has(t)).sort(), 'listed here, but gone from the database').toEqual([]);
    expect(Object.keys(IN_FILE).filter((t) => t in NOT_IN_FILE)).toEqual([]);
    // every other kind of link: a new one, with any delete rule, has to be put on a list
    const emptied = (await owner.query(
      `SELECT t.relname || '.' || a.attname AS name FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
        WHERE c.contype = 'f' AND c.confrelid = 'operational.accounts'::regclass AND c.confdeltype <> 'c' ORDER BY 1`)).rows.map((x) => x.name as string);
    expect(emptied).toEqual([...Object.keys(EMPTIED_IN_FILE), ...Object.keys(EMPTIED_NOT_IN_FILE)].sort());
    const file = await rights.exportData((await man()).accountId);
    expect([...new Set([...Object.values(IN_FILE), ...Object.values(EMPTIED_IN_FILE)])].filter((part) => !(part in file)), 'parts the file does not have').toEqual([]);
  });

  it('what was missing is there: his reports in his words, his lessons, the rallies he asked for, his notifications', async () => {
    const a = await man(), b = await man(), staff = await man(), post = randomUUID();
    await owner.query(`INSERT INTO operational.rooms (id, name, description, minors) VALUES ('father', 'Fathers', 'made up for a test', false) ON CONFLICT (id) DO NOTHING`);
    await owner.query(`INSERT INTO operational.posts (id, account_id, room_id, body) VALUES ($1, $2, 'father', 'a synthetic post')`, [post, b.accountId]);
    for (const [who, words] of [[a, 'my words'], [b, 'his words']] as const) {
      await owner.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, status, decided_by, decided_at, decision_note) VALUES ($1, 'post', $2, 'father', $3, 'removed', $4, now(), 'a staff note')`, [who.accountId, post, words, staff.accountId]);
      await owner.query(`INSERT INTO operational.lesson_progress (account_id, track_id, done) VALUES ($1, $2, 3)`, [who.accountId, words.slice(0, 3)]);
      await owner.query(`INSERT INTO operational.rally_requests (post_id, account_id) VALUES ($1, $2)`, [post, who.accountId]);
      await owner.query(`INSERT INTO operational.notifications (account_id, kind, text, ref, read_at) SELECT $1, 'System', $2 || ' ' || n, 'a-staff-ref', CASE WHEN n = 1 THEN now() END FROM generate_series(1, 60) n`, [who.accountId, words]);
    }
    await owner.query(`INSERT INTO operational.posts (account_id, room_id, body, visibility) VALUES ($1, 'father', 'for trusted men', 'trusted')`, [a.accountId]);
    const file = await rights.exportData(a.accountId);
    expect(file.posts).toEqual([expect.objectContaining({ body: 'for trusted men', visibility: 'trusted', rally_opened_at: null, rally_declined_at: null })]);
    expect(file.reportsYouMade).toEqual([{ about: 'post', which: post, roomId: 'father', yourWords: 'my words', at: expect.any(Date) }]);
    expect(file.lessons).toEqual([{ lesson: 'my ', done: 3, updatedAt: expect.any(Date) }]);
    expect(file.ralliesYouAskedFor).toEqual([{ postId: post, at: expect.any(Date) }]);
    expect(file.notifications).toHaveLength(60); // all of them, not the 50 the page shows
    expect(file.notifications.filter((n) => n.readAt).map((n) => n.text)).toEqual(['my words 1']);
    const all = JSON.stringify(file);
    for (const never of ['his words', 'a staff note', 'a-staff-ref', '"removed"', staff.accountId]) expect(all, never).not.toContain(never);
    await owner.query(`DELETE FROM operational.posts WHERE id = $1`, [post]);
    await owner.query(`DELETE FROM operational.reports WHERE reporter_account_id = ANY($1)`, [[a.accountId, b.accountId]]);
  });

  it('a request for a person: every column and every note beside it is in his file, named there as left out, or says here why not', async () => {
    const IN = ['id', 'created_at', 'source', 'status', 'content_enc'], NAMED = ['severity_tier', 'claimed_by', 'claimed_at'];
    const OURS: Record<string, string> = { raised_by: 'that it is his is why it is here', name_waits: 'that his name was still to come; it is his by now, or it would not be here', client_ref: 'a random number of his own phone, so that one press is one request', timeout_at: 'our own waiting time', lease_until: 'our own waiting time', alert_round: 'how often staff were called', round_started_at: 'how often staff were called', reachability: 'never set by the app', source_system: 'which program wrote it', captured_at: 'the same time as created_at', derived_from: 'which program wrote it', pipeline_version: 'which program wrote it' };
    const has = (await owner.query(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'clinical' AND table_name = 'crisis_tickets'`)).rows.map((r) => r.c as string);
    expect([...IN, ...NAMED, ...Object.keys(OURS)].sort()).toEqual(has.sort()); // a new column: decide, and say so
    const a = await man(), triage = await import('../../src/lib/server/triage'), META = { attemptedSeconds: 7200, yesSeconds: 60, pressedSeconds: 30, floodGroup: 'never-in-his-file' };
    for (const hint of ['not_safe', 'other_danger', 'heavy'] as const) await triage.raiseTicket({ source: hint === 'heavy' ? 'checkin' : 'help', raisedBy: a.accountId, hint, meta: META });
    const kept = (await owner.query(`SELECT DISTINCT jsonb_object_keys(meta) AS k FROM clinical.ticket_events e JOIN clinical.crisis_tickets t ON t.id = e.ticket_id WHERE t.raised_by = $1 AND e.kind = 'created'`, [a.accountId])).rows.map((r) => r.k as string);
    expect(kept.sort(), 'source, hint and the times are in it; tier and the burst are named as left out').toEqual(['attemptedSeconds', 'floodGroup', 'hint', 'pressedSeconds', 'source', 'tier', 'yesSeconds']);
    const file = await rights.exportData(a.accountId), theirs = file.helpRequests as unknown as Record<string, unknown>[];
    expect(theirs.map((r) => r.why)).toEqual(['You pressed "I\'m not safe right now".', 'You said that somebody else is in danger.', 'You chose the heaviest face in a check-in.']); expect(theirs[0]).toMatchObject({ waitedOnYourPhone: '7200 seconds', youSaidYesToSendingIt: expect.any(String), youPressedAgain: expect.any(String), source: 'help', status: expect.any(String) });
    expect(JSON.stringify(file)).not.toMatch(/never-in-his-file|floodGroup|severity|"tier"/);
    expect(file.notice).toContain('If a request for a person went without your name, it is not in this copy, and it is not deleted with your account, because it is not kept under your handle.'); const none = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' } as never); expect(theirs.some((t) => t.id === none.ticketId)).toBe(false);
    for (const said of ['how urgent our rules marked it', 'its status and the list called accessLog show', 'which professional took it', 'one of many from the same connection', 'newest 500 entries', 'your two-step secret', 'the address that phone alerts go to', ...Object.values(NAMED_AS)]) expect(file.notice).toContain(said);
    expect(Object.keys(NAMED_AS).filter((t) => !(t in NOT_IN_FILE))).toEqual([]); expect(Object.keys(NOT_IN_FILE).filter((t) => !(t in NAMED_AS) && !NOT_HIS.includes(t)), 'left out of the file: the notice names it, or it is not about him').toEqual([]);
    expect(file.notice).not.toMatch(/everything/i);
    await owner.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [a.accountId]);
  });
  it('what the notice says of a request that was taken is what the file shows: the status and the list of events, never who; and that list stops at the newest 500', async () => {
    const a = await man(), pro = await man(), triage = await import('../../src/lib/server/triage'), t = await triage.raiseTicket({ source: 'help', raisedBy: a.accountId, hint: 'not_safe', meta: {} }), { auditEvent } = await import('../../src/lib/server/audit');
    const ticketId = (await owner.query(`SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1`, [a.accountId])).rows[0].id as string; expect(t).toBeTruthy();
    expect(await triage.claimTicket(ticketId, pro.accountId)).toBe(true);
    const file = await rights.exportData(a.accountId), events = file.accessLog.map((e) => e.event_type); expect(file.helpRequests[0].status).toBe('claimed');
    expect(events.filter((e) => /claim|broadcast/.test(e)).length, events.join()).toBeGreaterThan(0); expect(JSON.stringify(file)).not.toContain(pro.accountId);
    for (let i = 0; i < 510; i += 30) await Promise.all(Array.from({ length: 30 }, () => auditEvent(a.accountId, 'subject.access_export', {})));
    expect((await rights.exportData(a.accountId)).accessLog).toHaveLength(500); await owner.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [a.accountId]);
  }, 60_000);
  it('a professional gets the name of the document they uploaded, never where it is kept', async () => {
    const a = await man();
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band) VALUES ($1, 'Counsellor', '1-3')`, [a.accountId]);
    await owner.query(`INSERT INTO operational.expert_credentials (account_id, kind, original_name, mime, bytes, sha256, storage_path) VALUES ($1, 'certificate', 'my-certificate.pdf', 'application/pdf', 9, repeat('a', 64), 'kept/here')`, [a.accountId]);
    const file = await rights.exportData(a.accountId);
    expect(file.expertFile?.credentials).toEqual([{ kind: 'certificate', fileName: 'my-certificate.pdf', mime: 'application/pdf', bytes: 9, uploaded_at: expect.any(Date) }]);
    expect(JSON.stringify(file)).not.toContain('kept/here');
  });

  it('his sign-in and his staff duty: that they are there and when, never a code, a key or a colleague\'s note', async () => {
    const a = await man(), admin = await man(), him = await man(), key = randomBytes(16).toString('base64url');
    expect((await rights.exportData(a.accountId)).staffDuty).toEqual({ timeBookedWithYou: [], onCall: null, readingPaused: [] });
    await owner.query(`UPDATE operational.recovery_codes SET used_at = now() WHERE id = (SELECT id FROM operational.recovery_codes WHERE account_id = $1 LIMIT 1)`, [a.accountId]);
    await owner.query(`INSERT INTO operational.webauthn_credentials (id, account_id, public_key, label) VALUES ($1, $2, $3, 'my phone')`, [key, a.accountId, randomBytes(77)]);
    await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, true, false)`, [a.accountId]);
    await owner.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 9)`, [a.accountId]);
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = $2, release_note = 'a colleague wrote this' WHERE account_id = $1`, [a.accountId, admin.accountId]);
    await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time) VALUES ($1, $2, 'Call', 'Mon 5', '10:00')`, [him.accountId, a.accountId]);
    await owner.query(`UPDATE operational.accounts SET mfa_enrolled_at = now() WHERE id = $1`, [a.accountId]);
    const file = await rights.exportData(a.accountId);
    expect(file.signIn).toEqual({ twoStepSince: expect.any(Date), recoveryCodes: [{ usedAt: expect.any(Date) }, ...Array(4).fill({ usedAt: null })], passkeys: [{ label: 'my phone', addedAt: expect.any(Date), lastUsedAt: null }] });
    expect(file.staffDuty).toEqual({ timeBookedWithYou: [expect.objectContaining({ mode: 'Call', day: 'Mon 5', time: '10:00', status: 'requested' })], onCall: { active: false, backup: true }, readingPaused: [{ from: expect.any(Date), until: expect.any(Date), why: 'many protected records (help requests or registration numbers) were opened from this account in a short time', readInThatTime: 9 }] });
    expect(file.notice).toContain('the note a colleague wrote when it was allowed again');
    const held = (await owner.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = 'staff_holds'`)).rows.map((r) => r.column_name).sort();
    expect(held, 'a new column here: is it in his file, or named in the notice?').toEqual(['account_id', 'held_at', 'id', 'pipeline_version', 'reads_in_window', 'reason', 'release_note', 'released_at', 'released_by', 'source']);
    const all = JSON.stringify(file);
    for (const never of [key, '$argon2', 'a colleague wrote this', 'decrypt_rate', admin.accountId, him.handle, him.accountId]) expect(all, never).not.toContain(never);
    await owner.query(`DELETE FROM operational.staff_holds WHERE account_id = $1`, [a.accountId]);
  });
});
