import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L942: after a key leak a person opens these pages. Two of them still said keys can't be changed, after the tool existed. */
const read = (p: string) => fs.readFileSync(p, 'utf8');
const RUNBOOK = 'docs/runbooks/field-key-rotation.md';

describe('what the documents say about changing the encryption key is true', () => {
  it.each(['docs/HANDOVER.md', 'docs/runbooks/backup-restore.md'])('%s leads to the runbook and never says it is not built', (p) => {
    expect(read(p)).toContain(RUNBOOK);
    expect(read(p)).not.toMatch(/rotation is not built|no re-encryption tool/i);
  });
  it('the security map and the summary do not call the new format unused', () => {
    for (const p of ['docs/standards/asvs-5.0-map.md', 'docs/submission/TECHNICAL_SUMMARY.md']) expect(read(p)).not.toMatch(/no call site uses it|does not record which key|rotation is not built/i);
  });
  it('no document claims more than is true: which values are tied to their row, and what a check of the keys can see', () => {
    expect(read('docs/standards/asvs-5.0-map.md')).not.toMatch(/no purpose binding|carry no type or purpose/i);
    expect(read('docs/submission/TECHNICAL_SUMMARY.md')).toMatch(/Values written before the switch get all of this only when a tool re-seals them/);
    expect(read(RUNBOOK)).toMatch(/It can't see a wrong key when no staff/);
    expect(read('docs/runbooks/breach.md')).toContain('field.reseal_started');
  });
  it('the deploy guide says how far back a rollback may go', () => expect(read('docs/DEPLOY.md')).toMatch(/once `FIELD_WRITE_FORMAT=mcs2` is set, do not roll back to a version from before the sealed field format/));
  it('the runbook names every option the tool has and no other, keeps retired keys for old backups, and adds a key everywhere before using it', () => {
    const book = read(RUNBOOK), tool = read('tools/rekey-fields.mjs');
    const has = [...tool.match(/parseArgs\(\{ options: \{(.*?)\} \}\)/)![1].matchAll(/(\w+): \{ type/g)].map((m) => '--' + m[1]);
    expect([...new Set(book.replace(/`[^`]*(?:provision-db|pg_restore)[^`]*`|`--(?:exit-on-error|no-owner|set-passwords)`/g, '').match(/(?<![\w-])--[a-z]+/g))].sort()).toEqual(has.sort());
    expect(book).toMatch(/Keep a retired key offline until the last backup/);
    expect(book.indexOf('FIELD_ACTIVE_KEY_ID=1`')).toBeGreaterThan(0);
    expect(book.indexOf('FIELD_ACTIVE_KEY_ID=1`')).toBeLessThan(book.indexOf('FIELD_ACTIVE_KEY_ID=2`'));
  });
  it('the runbook says what the release does with the keys, that a wrong key is kept until what it sealed is moved, and that a restored app stays closed', () => {
    const book = read(RUNBOOK);
    expect(book).not.toMatch(/does not look whether the keys open/); expect(read('tools/release.mjs')).toContain('tools/key-check.mjs');
    for (const said of ['**Never throw away the wrong key**', '## If a wrong key was in place for a while', 'keep the app closed until', '`subject.deleted`', '`meta.accountRef`']) expect(book, said).toContain(said);
  });
  it('the report, the plan, the legal page and the code say what is true now', () => {
    const report = read('docs/submission/HONESTY_REPORT.md'), routed = read('fly.toml').match(/\[\[http_service\.checks\]\][\s\S]*?path = "([^"]+)"/)![1];
    expect(report).not.toMatch(/release command = migrate \+ provision\)/); expect(report).toContain(`\`${routed}\` as the check that decides routing`);
    for (const name of read('src/lib/server/metrics.ts').match(/const FAIL_OPEN: FailOpen\[\] = \[([^\]]+)\]/)![1].match(/\w+/g)!) expect(report, name).toContain(name);
    expect(report).toContain(`${Object.keys(JSON.parse(read('config/monitor.v0.json')).detectors).length} detectors today`);
    for (const p of ['config/plan-tracker.v0.json', 'docs/plan/v2-tracker.md']) expect(read(p), p).not.toMatch(/no call site|not merged yet/);
    expect(read('docs/legal/staff-lawful-basis.md')).not.toMatch(/none of this leaves the SA region/);
    expect(read('src/lib/server/crypto.ts')).not.toMatch(/WP-4|reads a value from a cookie/);
  });
  it('a restored backup brings back men and words that left: the runbook says what to take from the live database, and never restores over it', () => {
    const book = read(RUNBOOK);
    for (const said of ['into a NEW database, never over the live one', 'Requested deletions', 'a cancelled deletion', 'Finished deletions', 'Consents', 'Items taken back', 'Keep the live audit log']) expect(book, said).toContain(said);
  });
  it('the new form comes before a new key, and the pack is closed before the next step', () => {
    const book = read(RUNBOOK);
    expect(book.indexOf('FIELD_WRITE_FORMAT=mcs2`')).toBeGreaterThan(0);
    expect(book.indexOf('## Step 0')).toBeLessThan(book.indexOf('## Step 1'));
    expect(book).toContain('Then close the pack before your next step');
  });
  it('L942: separate keys and row binding are promised only once the new format is switched on, wherever they are promised', () => {
    const one = 'Each kind of field has its own key, derived from one server key, once the new format is switched on; separate keys per record are later work';
    for (const p of ['docs/submission/DECK_OUTLINE.md', 'docs/submission/DEMO_SCRIPT.md']) expect(read(p).toLowerCase(), p).toContain(one.toLowerCase());
    for (const p of ['docs/submission/TECHNICAL_SUMMARY.md', 'docs/standards/asvs-5.0-map.md']) for (const l of read(p).split('\n').filter((x) => /its own (derived )?key|tied to its own row|Every writer uses MCS2/i.test(x))) expect(l, p).toMatch(/FIELD_WRITE_FORMAT=mcs2/);
  });
  it('L942: the runbook says who is not called, what stops with refused settings, and how the incident ends', () => {
    const book = read(RUNBOOK);
    for (const said of ['It calls nobody: a person has to look', 'the staff alerts and the monitor do not start either', "UPDATE monitor.incidents SET status = 'guarded'", 'no open `field_keys` incident', 'purgeOnce', 'clinical.expert_questions', 'one-off job', '`lostForGood`', 'delete every session in the restored database']) expect(book, said).toContain(said);
    expect(book).not.toMatch(/the monitor pages|and pages\b/);
  });
  it('L942: the runbook gives the rule the key check really has, and keeps a name and an unanswered question out of a public file', () => {
    const book = read(RUNBOOK); expect(read('src/lib/server/field-reseal.ts')).toContain('t.not >= t.opened'); expect(book.match(/at least as many of the sampled values under one key fail as open/g)).toHaveLength(2); expect(book).not.toContain('no good one beside it');
    for (const said of ['`by` is a role, never a name', 'Until the lawyer has answered row 5', 'the old key stays', 'can\'t be taken back']) expect(book, said).toContain(said);
  });
  it('L942: after a leak everybody who can be affected is counted, also staff and who has left; and the notice says where each fact is when there is no pack', () => {
    const leaked = read('docs/runbooks/breach.md').split('## If an encryption key leaked')[1].split('\n## ')[0], notice = read('docs/legal/s22-breach-notice-template.md');
    for (const said of ['No list of affected people exists', 'also if it has since been moved to a new key', 'men who have left since', 'staff', 'what is not encrypted in it']) expect(leaked, said).toContain(said);
    for (const row of ['| When it was found', '| Whose information']) expect(notice.split('\n').find((l) => l.startsWith(row)), row).toContain('leaked key');
    expect(notice.split('\n').find((l) => l.startsWith('| When it was found'))).toContain('never the opened time of a pack that a run of the key tool opened');
  });
  it('L942: the staff page has the key-change tool in a row of its own, and every row is asked about; the report says a run opens a pack too', () => {
    const page = read('docs/legal/staff-lawful-basis.md'), row = page.split('\n').find((l) => l.startsWith('| 14 |'))!; for (const said of ['tools/rekey-fields.mjs', 'every stored value', 'Notice']) expect(row, said).toContain(said);
    const asked = page.split('\n').find((l) => l.startsWith('4. '))!, nums = new Set([...asked.matchAll(/(\d+)(?:(?:–| to )(\d+))?/g)].flatMap((m) => Array.from({ length: Number(m[2] ?? m[1]) - Number(m[1]) + 1 }, (_, i) => Number(m[1]) + i)));
    const notice = page.split('\n').filter((l) => /^\| \d+ \|/.test(l) && /\*\*Notice\*\*/.test(l.split('|')[6])).map((l) => Number(l.split('|')[1])); expect(notice.length).toBeGreaterThan(10); expect(notice.filter((n) => !nums.has(n)), 'a row with a notice that question 4 does not name').toEqual([]); expect(read('docs/quality/signoff/lawyer-lost-words.md').split('\n').find((l) => l.startsWith('| 8 |'))).toContain('staff');
    expect(read('docs/submission/HONESTY_REPORT.md')).toContain('A run of the key tool opens one too, also a run that only counts');
  });
  it('L942: the rules of the build name the one exception to the reading limit, and the ledger never counts tests in no files', () => {
    const rule = read('CLAUDE.md').split('\n').find((l) => l.includes('decryption gated, rate-limited and logged'))!; for (const said of ['tools/rekey-fields.mjs', '27 Dec 2026', 'lockdown still stops it']) expect(rule).toContain(said);
    expect(read('BUILD_LEDGER.md')).not.toMatch(/\b0 (browser|test) files: \d+ passed/);
  });
  it('L942: the lawyer reads every line in which a man is told that his words are lost', () => {
    const page = read('docs/quality/signoff/lawyer-lost-words.md');
    // every piece of text under src that says so, by what it says: one that is on neither list fails, so a new line has to be placed
    const SAYS = /can't open (what|this one now)|not be opened|cannot be opened|could not be read|lost (these words|what you wrote|for good)|could not keep them|could not be saved|could not keep it either|Not saved: the fault|may open again|not open your|not read your words|One or more messages/;
    const NOT_HIS: Record<string, string> = {
      'lib/offline-fallback.ts': 'the help card, no words of his', 'lib/server/field-reseal.ts': 'the key tool, read by the person who runs it', 'lib/server/care.ts': 'shown to the professional only, on the clinician\'s sheet (line 11)',
      'routes/expert/+page.server.ts': 'the professional', 'routes/expert/alerts/Body.svelte': 'the professional, his own number', 'routes/expert/alerts/+page.server.ts: That could not be saved. The fault is on our side. Tell an admin, and keep the on-call queue open: no alert may reach you.': 'the professional, his own phone', 'routes/expert/care/[id]/Body.svelte': 'the professional', 'routes/verify/+page.server.ts': 'the admin', 'routes/admin/security/verify/+page.svelte': 'the admin, a file he brings himself',
      'routes/goals/+page.svelte: could not be opened on this phone.': 'kept on his phone only, never with us', 'routes/journal/+page.svelte': 'kept on his phone only, never with us',
      'lib/server/crypto.ts: field could not be opened': 'an error for the program'
    };
    const code = (f: string) => read('src/' + f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[\s;,{(])\/\/[^\n]*/g, '$1');
    const found = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).map((f) => f.replace(/\\/g, '/')).filter((f) => /\.(svelte|ts|js)$/.test(f)).flatMap((f) => (code(f).match(/[^<>{}`"\n]+/g) ?? []).flatMap((r) => r.split(/(?<![A-Za-z.])'|'(?![A-Za-z])/)).filter((t) => SAYS.test(t)).map((t) => [f, t.replace(/\$$/, '').trim()] as const));
    // and what else such a line can say: the words that stand in quotes inside { } on it
    for (const f of new Set(found.map((x) => x[0]))) for (const line of code(f).split('\n').filter((l) => SAYS.test(l))) for (const [, part] of line.matchAll(/\{([^{}]*)\}/g)) for (const [, t] of part.matchAll(/(?<!\w)'((?:[^'\\]|\\.)+)'/g)) if (/\w+ \w+ \w+/.test(t)) found.push([f, t.replace(/\\'/g, "'").trim()]);
    expect(found.length).toBeGreaterThan(40); const used = new Set<string>();
    for (const [f, t] of found) { const why = [f, `${f}: ${t}`].find((k) => k in NOT_HIS); if (why) used.add(why); else expect(page, f).toContain(t); }
    expect(Object.keys(NOT_HIS).filter((k) => !used.has(k)), 'left out, and not there any more').toEqual([]);
    for (const p of ['docs/legal/staff-lawful-basis.md', 'docs/quality/signoff/lawyer-lost-words.md']) expect(read(p), p).toContain('up to five values in each stored form, old and new, under each key');
  });
  it('L942: the planted-fault run of each file this unit changed uses every fast test that loads it, and the ones written for it', () => {
    const lists = read('tools/mutation-run.mjs');
    for (const [name, also] of [['triage', ['no-key-help']], ['checkin', ['no-key-help']], ['crypto', ['no-key-help', 'words-not-readable', 'decrypt-guard']], ['care', ['words-not-readable']]] as const) {
      const at = lists.indexOf(`\n  ${name}: { file:`), list = lists.slice(at, lists.indexOf(']', at)); expect(at, name).toBeGreaterThan(-1);
      for (const t of also) expect(list, name).toContain(`T('${t}')`);
      const loads = fs.readdirSync('tests/unit').filter((f) => f.endsWith('.test.ts') && new RegExp(`(import\\(|from )'\\.\\./\\.\\./src/lib/server/${name}'`).test(read('tests/unit/' + f))); expect(loads.length, name).toBeGreaterThan(0); for (const f of loads) expect(list, name).toContain(`U('${f.replace('.test.ts', '')}')`);
    }
  });
  it('L942: every file that the pages for the lawyer and the runbooks about keys and leaks name is there', () => {
    for (const p of ['docs/quality/signoff/lawyer-lost-words.md', 'docs/runbooks/field-key-rotation.md', 'docs/runbooks/breach.md', 'docs/runbooks/backup-restore.md']) {
      const named = [...read(p).matchAll(/`((?:src|docs|db|config|tools|tests|scripts|operator)\/[^`\s*<>]+)`/g)].map((m) => m[1].replace(/:\d+(-\d+)?$/, '')); expect(named.length, p).toBeGreaterThan(2); expect(named.filter((f) => !fs.existsSync(f)), p).toEqual([]);
    }
  });
  it('L942: the lawyer reads the two ways a man is told by a message, who is never told, and whose values the key check opens', () => {
    const rows = read('docs/quality/signoff/lawyer-lost-words.md').split('\n'), row = (n: number) => rows.find((l) => l.startsWith(`| ${n} |`))!;
    for (const said of ['in two cases only', '"Not this time"', 'nothing ever tells him, not even a file', 'The app sends no words with a request today']) expect(row(3), said).toContain(said);
    for (const t of [row(9), read('docs/legal/staff-lawful-basis.md').split('\n').find((l) => l.startsWith('| 13 |'))!]) { expect(t).toContain('professionals who applied'); expect(t).toContain('declined'); }
  });
  it('L942: a restore on the live server changes no login, and on a new one the walls are made first', () => {
    const book = read('docs/runbooks/field-key-rotation.md'); for (const said of ['`node tools/provision-db.mjs --roles-only`', 'pg_restore --exit-on-error', 'the same name as the owner of the old database', 'with only the database name changed', 'never use it there']) expect(book, said).toContain(said);
    expect(read('docs/runbooks/backup-restore.md')).toContain('with only the database name changed'); expect(read('docs/DEPLOY.md')).toContain("It can't know whether it is this app's address");
  });
  // main had run every file up to 0081 when this rule came; migrate.mjs runs any file that is new to a database, whatever its number
  const NEW = (f: string) => f >= '0082';
  it('L942: a new index on the audit log is never built without a time limit: every line written there waits for it, "I\'m not safe" included', () => {
    const late = fs.readdirSync('db/migrations').filter(NEW).filter((f) => /CREATE (UNIQUE )?INDEX (?!CONCURRENTLY)[^;]* ON audit\.log/.test(read('db/migrations/' + f))); expect(late).toContain('0196_reseal_run_index.sql');
    for (const f of late) {
      const sql = read('db/migrations/' + f), at = sql.search(/^CREATE/m), ms = (limit: string) => { const m = new RegExp(`^SET LOCAL ${limit} = '(\\d+)(ms|s)';`, 'm').exec(sql); expect(m, `${f} ${limit}`).not.toBeNull(); expect(m!.index).toBeLessThan(at); return Number(m![1]) * (m![2] === 's' ? 1000 : 1); };
      // one file is one transaction: the log stays shut from the first statement on it to the end, so it is the sum that counts, and nothing that is not about the log may come after that
      const made = sql.slice(sql.search(/^CREATE [^;]* ON audit\.log/m)).split(';').map((x) => x.trim()).filter((x) => x && !/^(--.*\s*)+$/.test(x)); for (const x of made) expect(x, f).toMatch(/ON audit\.log/);
      expect(ms('statement_timeout') * made.length, f).toBeLessThanOrEqual(2000); expect(ms('lock_timeout'), f).toBeLessThanOrEqual(2000);
    }
  });
  /** what is wrong with this file's limits, for a table that a request for help (or his yes to it) is written to. An index on a table made in the same file holds nobody up */
  const limits = (raw: string): string[] => {
    const sql = raw.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim(), STORE = String.raw`(ONLY |IF EXISTS |IF NOT EXISTS )*(clinical\.|audit\.|operational\.consent_)`, no: string[] = [];
    const OWN = STORE.replace('consent_)', '(consent_|accounts\\b))'), takes = new RegExp(`(ALTER TABLE|DROP TABLE|TRUNCATE( TABLE)?|LOCK( TABLE)?) ${OWN}|DROP INDEX (CONCURRENTLY )?(IF EXISTS )?(clinical|audit|operational)\\.|REFERENCES (clinical\\.|operational\\.consent_)|(CREATE|DROP)( OR REPLACE)?( CONSTRAINT)? TRIGGER[^;]* ON ${OWN}|CREATE (UNIQUE )?INDEX (?!CONCURRENTLY)[^;]* ON ${STORE}`, 'i');
    if (!takes.test(sql)) return no;
    const first = (limit: string) => new RegExp(`^(SET LOCAL \\w+ = '\\w+';\\s*)*SET LOCAL ${limit} = '(2s|1s|1?\\d{1,3}ms)';`).test(sql);
    if (!first('lock_timeout')) no.push('no limit on the wait for the lock');
    const made = [...sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?([\w.]+)/gi)].map((m) => m[1]);
    if ([...sql.matchAll(/CREATE (?:UNIQUE )?INDEX (?!CONCURRENTLY)[^;]*? ON (?:ONLY )?([\w.]+)/gi)].some((m) => /^(clinical\.|audit\.|operational\.consent_)/.test(m[1]) && !made.includes(m[1])) && !first('statement_timeout')) no.push('no limit on the build');
    return no;
  };
  it('L942: a migration that must have a crisis table for itself gives up waiting for it: every "I\'m not safe" waits behind it', () => {
    const files = fs.readdirSync('db/migrations').filter((f) => f.endsWith('.sql') && NEW(f)); expect(files).toContain('0224_checkin_hint_never.sql');
    for (const f of files) expect(limits(read('db/migrations/' + f)), f).toEqual([]);
    expect([NEW('0081_contact_notes.sql'), NEW('0125_x.sql')], 'a low number that main has not run yet is new').toEqual([false, true]);
  });
  it('L942: that rule knows every way to take such a table', () => {
    const LOCK = ['no limit on the wait for the lock'], SET = "SET LOCAL lock_timeout = '2s';\n";
    for (const sql of ['ALTER TABLE\n  clinical.crisis_tickets ADD COLUMN x int;', 'DROP INDEX clinical.i;', 'DROP INDEX IF EXISTS operational.i;', 'ALTER TABLE operational.accounts ADD COLUMN x int;', 'LOCK TABLE operational.accounts;', 'CREATE TRIGGER t BEFORE UPDATE ON operational.accounts EXECUTE FUNCTION f();', 'ALTER TABLE clinical.crisis_tickets ADD COLUMN x int;', 'ALTER TABLE ONLY clinical.crisis_tickets ADD COLUMN x int;', 'ALTER TABLE IF EXISTS clinical.ticket_events DROP COLUMN x;', 'CREATE TABLE clinical.x (ticket_id uuid REFERENCES clinical.crisis_tickets(id));', 'CREATE TRIGGER t BEFORE INSERT ON clinical.ticket_events EXECUTE FUNCTION f();', 'CREATE OR REPLACE TRIGGER t BEFORE INSERT ON clinical.ticket_events EXECUTE FUNCTION f();', 'CREATE CONSTRAINT TRIGGER t AFTER INSERT ON clinical.ticket_events EXECUTE FUNCTION f();', 'DROP TRIGGER t ON audit.log;', 'DROP TABLE clinical.x;', 'TRUNCATE clinical.x;', 'LOCK TABLE clinical.crisis_tickets;', 'ALTER TABLE operational.consent_records ADD COLUMN x int;', 'ALTER TABLE operational.consent_wordings ADD COLUMN x int;']) {
      expect(limits(sql), sql).toEqual(LOCK); expect(limits(SET + sql), sql).toEqual([]); expect(limits(sql + '\n' + SET), 'too late').toEqual(LOCK); expect(limits("SET LOCAL lock_timeout = '20s';\n" + sql), 'too long').toEqual(LOCK);
    }
    const index = 'CREATE INDEX i ON clinical.crisis_tickets (x);'; expect(limits(index)).toEqual([...LOCK, 'no limit on the build']); expect(limits(SET + index)).toEqual(['no limit on the build']); expect(limits(SET + "SET LOCAL statement_timeout = '500ms';\n" + index)).toEqual([]);
    expect(limits(SET + 'CREATE TABLE clinical.x (a int);\nCREATE INDEX i ON clinical.x (a);')).toEqual([]);
    for (const free of ['CREATE TABLE operational.x (a uuid REFERENCES operational.accounts(id));', 'ALTER TABLE operational.accounts_old ADD COLUMN x int;', "UPDATE clinical.ticket_events SET meta = '{}';", '-- ALTER TABLE clinical.crisis_tickets', 'ALTER TABLE analytics.events ADD COLUMN x int;', 'CREATE TABLE clinical.x (a int);']) expect(limits(free), free).toEqual([]);
  });
  it('L942: the word taken away by 0225 can be put back, and the file says how and why not', () => { expect(read('db/migrations/0225_checkin_hint_out.sql')).toMatch(/^-- Rollback: UPDATE clinical\.ticket_events SET meta = meta \|\| '\{"hint":"heavy"\}'/m); });
  it('L942: what he reads beside his fund request, and on the download page, is on the clinician\'s sheet in full', () => {
    const sheet = read('docs/quality/signoff/clinician-crisis-path.md'), fund = read('src/routes/better-man/brothers-fund/+page.svelte').match(/const whyLost[\s\S]*?\n  \};/)![0];
    const parts = [...fund.matchAll(/'([^']{12,})'|"([^"]{12,})"/g)].map((m) => (m[1] ?? m[2]).trim()); expect(parts).toHaveLength(6); const [gone, a, b, now, c, d] = parts;
    for (const whole of [`${gone} ${a}`, `${gone} ${b}`, `${now} ${c}`, `${now} ${d}`]) expect(sheet, whole).toContain(`"${whole}"`);
    expect(sheet).toContain('The page he downloads it from says: "Entries that are lost for good: 1. The fault is on our side. Asking again will not bring them back."'); const care = read('src/routes/care/+page.server.ts');
    for (const [, not, then] of care.matchAll(/noOne\(locals\.sessionUnknown, '([^']+)', '([^']+)'\)/g)) for (const w of [`${not} You are signed out. ${then}`, `${not} We can't tell who is signed in now. The fault is on our side.`]) expect(sheet, w).toContain(w);
  });
  it('L942: nobody is told that a key change seals everything again: questions to professionals stay under the old key, also after a leak', () => {
    const kept = [...read('src/lib/server/field-reseal.ts').matchAll(/purpose: '([^']+)'[^\n]*neverChanges: true/g)].map((m) => m[1]); expect(kept).toEqual(['expert.question.content', 'expert.answer.content']);
    const rows = read('docs/quality/signoff/lawyer-lost-words.md').split('\n'), row = (n: number) => rows.find((l) => l.startsWith(`| ${n} |`))!;
    expect(row(8)).toContain('except questions to professionals and their answers, which stay under their old key'); expect(row(7)).toContain('in the live database, every question a man sent to a professional');
    expect(read('docs/legal/staff-lawful-basis.md')).toContain('all except questions to professionals and their answers are sealed again'); expect(read('docs/runbooks/breach.md')).toContain('or the questions men sent to professionals and the answers in the live database'); expect(read('docs/runbooks/field-key-rotation.md')).toContain('whoever has the leaked key and can read the live database can still read every one');
  });
  it('L942: a restored backup is brought up to date before a row is copied; and the way back names the one migration that takes a word away', () => {
    const book = read('docs/runbooks/field-key-rotation.md'), at = (t: string) => { const i = book.indexOf(t); expect(i, t).toBeGreaterThan(-1); return i; }; expect(at('`node tools/migrate.mjs`')).toBeLessThan(at('copy these from the live database')); expect(at('`node tools/provision-db.mjs`')).toBeLessThan(at('copy these from the live database')); expect(read('docs/runbooks/backup-restore.md')).toContain('Run the migrations it does not have yet');
    const back = read('docs/DEPLOY.md').split('## Rollback')[1].split('\n## ')[0]; expect(back).not.toContain('no destructive migration exists'); for (const n of ['0224', '0225']) { expect(back).toContain(`\`${n}\``); expect(fs.readdirSync('db/migrations').filter((f) => f.startsWith(n))).toHaveLength(1); }
  });
  it('L942: a launch waits for a person who holds the keys offline', () => {
    const g = JSON.parse(read('config/prelaunch-gates.v0.json')).gates.find((x: { id: string }) => x.id === 'key-custody');
    expect([g.signedOff, g.blockingForProduction]).toEqual([false, true]);
    expect(read(g.source.file)).toContain(g.source.quote);
    expect(read(g.source.file)).toContain('a person, not an AI assistant');
  });
  it('L942: the second holder of the key is the proposal of the project itself, and still the operator\'s to decide', () => {
    const step = read('docs/runbooks/backup-restore.md').split('\n').find((l) => l.startsWith('2. Write down who holds it'))!;
    for (const said of ['tracker S-404', 'you have not decided', 'unreadable for good']) expect(step, said).toContain(said); expect(step).not.toContain('Proposed by the build');
  });
  it('L942 (sixteenth review): a yes he takes back: what the page says stands on the sheet word for word, both sheets say what stays, and the hazard table names it', () => {
    const sheet = read('docs/quality/signoff/clinician-crisis-path.md').split('\n').find((l) => l.startsWith('13. '))!, said = /One that is still waiting.*?stays there\./.exec(JSON.parse(read('config/copy-overrides.v0.json')).strings?.feelingsWithdrawBody?.value ?? read('config/copy-overrides.v0.json'))![0];
    expect(said).toContain('deleted, not sent'); expect(sheet).toContain(`"${said}"`); expect(sheet).not.toContain('says so before he confirms'); expect(sheet).toContain('a "Sign in" button as well');
    expect(read('docs/quality/signoff/lawyer-lost-words.md').split('\n').find((l) => l.startsWith('| 10 |'))).toContain('That request stays there when he takes back his yes');
    expect(read('docs/safety/stpa-crisis-path.md').split('\n').filter((l) => /^\| UCA-\d+ \| App \| Delete a check-in that waits/.test(l) && l.includes('tests/e2e/feelings-consent.spec.ts'))).toHaveLength(1);
    const app = read('src/lib/MockupApp.svelte'); for (const name of ['TOOK_BACK_LINE', 'DROPPED_LINE']) expect(sheet + read('docs/quality/signoff/clinician-crisis-path.md'), name).toContain(new RegExp(`const ${name} = '([^']+)'`).exec(app)![1]);
  });
  it('L942 (sixteenth review): the health consent can be taken back in the app, and no paper for the judges says it can\'t; a heavy check-in opens the help screen', () => {
    expect(read('src/lib/screens/PrivacyScreen.svelte')).toContain('feelings.withdraw');
    for (const f of ['HONESTY_REPORT', 'DEMO_SCRIPT', 'TECHNICAL_SUMMARY', 'DECK_OUTLINE']) { const page = read(`docs/submission/${f}.md`); expect(page, f).not.toMatch(/health consent has no switch (yet|in the app)|no switch for that one consent|Only the API can withdraw|does not take him to the help screens/); expect(page, f).toContain('has its own control'); }
  });
  it('L942 (sixteenth review): the breach page never sends somebody to a list of men that does not exist', () => {
    const page = read('docs/runbooks/breach.md'); expect(page).not.toMatch(/the men whose records are in `affected_record_ids`/); expect(page).toContain('`affected_record_ids` never names a man');
  });
  it('L942: the number of lines a clinician is asked to sign is the number that stands there', () => {
    const part = read('docs/quality/signoff/clinician-crisis-path.md').split(/\n(?=(?:#+ |\*\*))/).find((x) => /lines, none read by a clinician yet/.test(x.split('\n')[0]))!, WORDS = ['fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four'];
    const nums = [...part.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1])); expect(nums).toEqual(nums.map((_, i) => i + 1)); expect(part.split('\n')[0]).toContain(`${WORDS[nums.length - 15]} lines`);
  });
  it('L942: the breach test is "reasonable grounds to believe", and not knowing is not a no', () => {
    const page = read('docs/runbooks/breach.md'), leaked = page.split('## If an encryption key leaked')[1].split('\n## ')[0];
    expect(page.split('\n').find((l) => l.startsWith('4. **Decide'))).toMatch(/reasonable grounds to believe.*When you can't tell, treat it as possible.*⟦LAWYER to confirm/); expect(leaked).toContain('do not wait for proof'); expect(read('docs/quality/signoff/lawyer-lost-words.md')).toContain('"reasonable grounds to believe", not proof');
  });
  it('L942: the staff page asks the lawyer about every row that rests on the role, and about the phone alerts abroad', () => {
    const page = read('docs/legal/staff-lawful-basis.md'), rows = [...page.matchAll(/^\| (\d+) \|(.*)$/gm)].filter((m) => /\bas 1\b|Performance of (the role|a contract)/i.test(m[2])).map((m) => m[1]);
    const asked = page.split('\n').find((l) => l.startsWith('1. The basis for rows'))!; expect(rows.length).toBeGreaterThan(3); for (const r of rows) expect(asked, `row ${r}`).toMatch(new RegExp(`\\b${r}\\b`));
    expect(JSON.parse(read('config/alerting.v0.json')).pushHosts.length).toBeGreaterThan(0); expect(page.split('\n').find((l) => l.startsWith('5. Cross-border'))).toMatch(/push service.*WinSMS.*s20 to 21/);
  });
  it('L942: what a new SESSION_SECRET does is said as it is: it signs nobody out', () => {
    const used = fs.readdirSync('src/lib/server', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && read('src/lib/server/' + f).includes('env().SESSION_SECRET')).map((f) => f.replace(/\\/g, '/')).sort(); expect(used).toEqual(['flood.ts', 'ratelimit.ts', 'security/ref.ts']);
    const map = read('docs/standards/asvs-5.0-map.md'); expect(map).not.toMatch(/SESSION_SECRET[^\n]{0,80}used nowhere/); for (const f of used) expect(map).toContain(`src/lib/server/${f}`);
    const book = read('docs/HANDOVER.md'); expect(book).not.toMatch(/every session is invalidated/); expect(book).toContain('**This signs nobody out:**');
  });
  it('the breach page never says the app knows who was read, and says how to look behind a planned run', () => {
    const page = read('docs/runbooks/breach.md');
    for (const said of ['After `decrypt_volume` that list is always empty', 's22-breach-notice-template.md', 'A real burst can hide behind it', 'a real burst opens a pack of its own', 'mostByOneActor']) expect(page, said).toContain(said);
  });
  it('the host steps: the check looks at /help, and the settings are checked before a release, on Fly and on Render', () => {
    const fly = read('fly.toml'), guide = read('docs/DEPLOY.md');
    expect(fly).toContain('tools/release.mjs');
    expect(guide).toMatch(/Health check path: `\/help`, never `\/api\/health`/);
    expect(guide).toMatch(/Pre-deploy command: `\/nodejs\/bin\/node tools\/release\.mjs`/);
  });
  it('the security map adds up: every total is the number of rows below it', () => {
    const map = read('docs/standards/asvs-5.0-map.md'), rows = [...map.matchAll(/^\| (\d+)\.\d+\.\d+ \| L(\d) \|.*?\| \*\*(MET|PARTIAL|GAP|N\/A|ORG)\*\* \|/gm)].map((m) => ({ chapter: m[1], level: m[2], is: m[3] }));
    const line = (name: string) => map.split('\n').find((l) => l.startsWith(name))!.replace(/\*/g, '').split('|').slice(3, 8).map(Number);
    const count = (of: typeof rows) => ['MET', 'PARTIAL', 'GAP', 'N/A', 'ORG'].map((is) => of.filter((r) => r.is === is).length);
    for (let c = 1; c <= 17; c++) expect(line(`| V${c} `), `V${c}`).toEqual(count(rows.filter((r) => r.chapter === String(c))));
    for (const l of ['1', '2']) expect(line(`| **Level ${l}**`), `level ${l}`).toEqual(count(rows.filter((r) => r.level === l)));
    expect(line('| **All rows in scope**')).toEqual(count(rows));
  });
  it('every line a clinician must sign about lost words is on the sheet, word for word', () => {
    const sheet = read('docs/quality/signoff/clinician-crisis-path.md').replace(/\s+/g, ' ');
    for (const [file, line] of [['src/routes/expert/+page.server.ts', /'(The words with this request could not be opened\.[^']+)'/], ['src/routes/expert/care/[id]/Body.svelte', /'(Some words here could not be opened\.[^']+)'/], ['src/routes/expert/care/[id]/Body.svelte', />\{[^}]+\}(You can't write to him now\.[^<]+)</], ['src/routes/care/Body.svelte', />(One or more messages could not be opened\.[^<]+)</],
      ['src/routes/mfa/+page.server.ts', /'(We could not check your code\.[^']+)'/], ['src/routes/signin/+page.server.ts', /'(We could not finish your sign-in\.[^']+)'/], ['src/lib/server/notifications.ts', /'(Something you wrote to MCSA could not be opened\.[^']+)'/], ['src/lib/server/crypto.ts', /'(\(This could not be opened\.[^']+)'/], ['src/lib/server/care.ts', /'(\(An on-call professional wrote here\.[^']+)'/], ['src/lib/server/rights.ts', /'(You sent words with this request[^']+)'/], ['src/lib/MockupApp.svelte', /ON_LIST_LINE = "([^"]+?) ?"/], ['src/lib/MockupApp.svelte', /OURS_LINE = '([^']+)'/],
      ['src/routes/care/Body.svelte', /(Messages can't be sent now\.[^<]+)</], ['src/routes/care/+page.server.ts', /"(We can't tell if that was sent\.[^"]+)"/], ['src/routes/mfa/enrol/+page.svelte', /\}(An authenticator app can't be set up now[^<]+)</], ['src/lib/server/access-log.ts', /help_request_lost: '([^']+)'/], ['src/lib/server/access-log.ts', /help_request_replies: '([^']+)'/], ['src/routes/care/Body.svelte', />(No new reply yet\.[^<]+)</], ['src/routes/care/Body.svelte', />(There is a reply below that was not[^<]+)</], ['src/routes/settings/contact/+page.svelte', />(We lost these words for good[^<{]+) \{/], ['src/routes/settings/contact/+page.svelte', /"(We can't take a new one now either\. Please try later\.)"/], ['src/routes/settings/contact/+page.svelte', />(We can't open this one now[^<{]+) \{/], ['src/lib/server/rights.ts', /`(THIS COPY IS NOT COMPLETE\. Entries that could not be opened now: )/], ['config/copy-overrides.v0.json', /"heavyRequestOnly": \{\s*"value": "([^"]+)"/]] as const) {
      const src = read(file), m = src.match(line), said = m?.[1]; expect(said, file).toBeTruthy(); expect(sheet, file).toContain(said);
      expect(src.slice(Math.max(0, m!.index! - 300), m!.index! + m![0].length + 300), `${file}: marked as not signed, beside the line itself`).toContain('⟦CLINICIAN-UNSIGNED⟧');
    }
  });
  it("L942: the lawyer's questions about lost words are on a page of their own, which a launch waits for", () => {
    const page = read('docs/quality/signoff/lawyer-lost-words.md'), g = JSON.parse(read('config/prelaunch-gates.v0.json')).gates.find((x: { id: string }) => x.id === 'lawyer-lost-words');
    expect([g.owner, g.signedOff, g.blockingForProduction, page.includes(g.source.quote)]).toEqual(['Operator + lawyer', false, true, true]);
    for (const said of ['Nothing here is signed', 'May they be deleted', 'must be reported', 'in a public file', 'must be done first', 'An old backup stays readable']) expect(page, said).toContain(said);
  });
  it('L942: the report counts the kinds of detector that there are today, and gives the older figures to the run they came from', () => {
    const kinds = Object.values(JSON.parse(read('config/monitor.v0.json')).detectors as Record<string, { class: string }>).map((d) => d.class), n = (c: string) => kinds.filter((k) => k === c).length, report = read('docs/submission/HONESTY_REPORT.md');
    expect(report).toContain(`${n('net-health')} net-health (tuned for recall), ${n('investigative')} investigative (tuned for precision)`);
    expect(report).toContain('the CI run named here had 10 (5 net-health, 5 investigative)'); expect(report).toContain(`The ${kinds.length - 10} detectors added since that run have no false-positive figure`);
  });
  it('L942: the rescue steps give settings the server accepts, and never drop a key that is in use', () => {
    const rescue = read(RUNBOOK).split('## If a wrong key was in place for a while')[1];
    for (const said of ['`FIELD_ACTIVE_KEY_ID=1` (the server refuses two keys with no active id)', '`FIELD_KEYS=1:<right>,2:<key in use>,3:<N>`, `FIELD_ACTIVE_KEY_ID=2`', 'Never leave out a key that stored words need', 'If Step 0 was not done yet, do it first', 'If W had another id']) expect(rescue, said).toContain(said);
    expect(read(RUNBOOK)).toMatch(/It stops too when it could not ask about every column/); expect(read('docs/DEPLOY.md')).toMatch(/or if it could not ask/);
  });
  it('L942: with no key no second factor signs in, a passkey neither: the runbook and the set-up page say so', () => {
    expect(read(RUNBOOK)).toContain('no professional can sign in with an authenticator app or with a passkey, only with a recovery code'); expect(read('src/routes/mfa/enrol/+page.svelte')).toContain('Then stay signed in: until this is fixed, you can only sign in again with a recovery code.');
  });
  it('L942: the lawyer is told what really opens a breach pack, that a leaked key opens none, and that no retention time is set', () => {
    const law = read('docs/quality/signoff/lawyer-lost-words.md'), breach = read('docs/runbooks/breach.md');
    expect(read('src/lib/server/monitor.ts').match(/EVIDENCE_TRIGGERS[^=]*= ([^;]+);/)![1].match(/'\w+'/g)).toEqual(["'audit_chain_broken'", "'decrypt_volume'"]);
    expect(law).toContain('none opens for a key that may have been seen by someone else'); expect(law).toContain('opens a breach pack that a person must close');
    expect(breach).toContain('## If an encryption key leaked'); expect(breach).toContain('no pack and no clock will be there'); expect(read(RUNBOOK)).toContain('"If an encryption key leaked"');
    const times = JSON.parse(read('config/retention.v0.json')).perTypeRetention as Record<string, unknown>; expect(Object.entries(times).every(([k, t]) => /note/i.test(k) || t === null)).toBe(true);
    for (const page of [law, read(RUNBOOK)]) expect(page).not.toMatch(/normal rules|retention rules allow/); expect(law).toContain('No retention time is set for any kind');
  });
  it('L942: every kind of staff value the key check opens is on the list of lawful bases', () => {
    const kinds = read('src/lib/server/field-reseal.ts').match(/const SAMPLES[^=]*= \[([^\]]+)\]/)![1].match(/[\w.]+(?=')/g)!, row = read('docs/legal/staff-lawful-basis.md').split('\n').find((l) => l.includes('The key check'))!;
    expect(kinds).toHaveLength(4); for (const k of kinds) expect(row, k).toContain(k);
  });
  it('L942: which keys a backup needs, and what going back can do, are said where a person looks', () => {
    for (const f of ['tools/restore-drill.mjs', 'docs/demo/restore-drill.md']) { const says = read(f).split('\n').find((l) => l.includes('readable only with'))!; expect(says, f).toContain('FIELD_KEYS'); expect(says, f).toContain('retired key'); }
    expect(read('docs/DEPLOY.md')).toContain('can put a second request on the queue after going back'); expect(read('docs/safety/stpa-crisis-path.md').split('\n').find((l) => l.startsWith('| UCA-21'))).toContain('no-key-help.test.ts');
  });
  it('L942: each line about a check-in that could not be saved is marked and on the sheet', () => {
    const app = read('src/lib/MockupApp.svelte'), sheet = read('docs/quality/signoff/clinician-crisis-path.md');
    for (const name of ['ON_LIST_LINE', 'KEPT_LINE', 'OURS_LINE', 'NOT_KEPT_HERE_LINE', 'OURS_NOT_KEPT_LINE']) { const [, , said, rest] = app.match(new RegExp(`const ${name} = (['"])(.+?)\\1;(.*)`))!; expect(sheet, name).toContain(said.trim()); expect(rest, name).toContain('⟦CLINICIAN-UNSIGNED⟧'); }
  });
  it('after a restore: words he corrected and places he left are named, by table, and so is the rule for everything else', () => {
    for (const t of ['room_members', 'room_prefs', 'crew_members', 'post_edits', 'dm_edits', 'in every table that names a man']) expect(read(RUNBOOK), t).toContain(t);
  });
  it('the health check is not called more than it is, and no launch gate asks for what nobody decided', () => {
    expect(read('fly.toml')).not.toContain('whole app is well');
    const gate = JSON.parse(read('config/prelaunch-gates.v0.json')).gates.find((g: { id: string }) => g.id === 'key-custody');
    expect(gate.title).not.toMatch(/second/); expect(read('BUILD_LEDGER.md')).toContain('`key-custody`');
  });
  it("the sheet a clinician signs holds the page's own new lines", () => {
    const sheet = read('docs/quality/signoff/clinician-crisis-path.md');
    for (const [file, line] of [['src/routes/expert/+page.server.ts', /'(He sent words with this request[^']+)'/], ['src/routes/expert/care/[id]/+page.server.ts', /'(We cannot say that was sent\.[^']+)'/]] as const) expect(sheet, file).toContain(read(file).match(line)?.[1]);
  });
  it('L942 (fifteenth review): the steps for a leaked database password do what they say', () => {
    const five = read('docs/HANDOVER.md').split('## 5. Rotate a secret')[1].split('\n## ')[0], steps = five.slice(five.indexOf('Database passwords:'));
    expect(steps.match(/```bash\n([^`]+)\n```/)![1]).toBe('npm run provision:db -- --set-passwords');
    // the tool never changes the owner's password, so the page may not say that it does
    const map = read('tools/provision-db.mjs').match(/const MAP = \[[\s\S]*?\n\];/)![0]; expect(map).not.toContain('PG_URL_OWNER'); expect(steps).toContain("The owner's own password is not changed by this");
    expect(steps.indexOf('pg_terminate_backend')).toBeGreaterThan(steps.indexOf('--set-passwords')); expect(steps).toContain('a connection that is already open stays open'); expect(read('docs/runbooks/breach.md')).toContain('`docs/HANDOVER.md` §5');
  });
  it('L942 (fifteenth review): what the phone-storage page and the honesty report say about a waiting check-in and the log', () => {
    const row = read('docs/gate0/05-device-storage-policy.md').split('\n').find((l) => l.startsWith('| Queued daily check-ins'))!; for (const said of ["our own server can't store it because its field key is missing", 'at once when he takes back his yes', 'One that waits on ANOTHER phone of his is not reached', 'OPERATOR TO CONFIRM']) expect(row, said).toContain(said);
    const report = read('docs/submission/HONESTY_REPORT.md'); expect(report).toContain('his answer waits for the log a second and a half at most'); expect(report).not.toMatch(/never waits for the log/);
  });
  it('L942 (fifteenth review): the lawyer is told that a deletion can wait without an end, for as long as nothing closes a request', () => {
    const law = read('docs/quality/signoff/lawyer-lost-words.md'), gap = JSON.parse(read('config/crisis-ticket-lifecycle.v0.json')).knownGap ?? ''; if (/No code path closes a ticket/.test(gap)) for (const said of ['Nothing in the app closes a request today', 'May a deletion wait without an end']) expect(law.split('\n').find((l) => l.startsWith('| 1 |')), said).toContain(said);
    expect(law.split('\n').find((l) => l.startsWith('| 10 |'))).toContain('May a check-in tapped before a withdrawal be stored under a later yes');
  });
  it('L942 (fifteenth review): the clinician reads that no phone rings without a key, and what the man reads then, word for word', () => {
    const sheet = read('docs/quality/signoff/clinician-crisis-path.md'), part = sheet.split('### When words can\'t be opened')[1].split('\n### ')[0], copy = read('config/copy-overrides.v0.json'), line = (k: string) => JSON.parse(`{${copy.match(new RegExp(`"${k}": \\{[^}]*\\}`))![0]}}`)[k].value as string;
    expect(part).toContain("With no key no professional's phone can ring"); for (const k of ['ticketSent', 'ticketLink', 'ticketNobodyYet']) expect(part, k).toContain(`"${line(k)}"`);
    expect(part.split('\n').find((l) => l.startsWith('13. '))).toContain('no request reached anybody'); expect(sheet).not.toContain('no phone is alerted until');
  });
  it('L942 (fifteenth review): the safety analysis has a row for a release that holds up a request', () => { expect(read('docs/safety/stpa-crisis-path.md')).toMatch(/^\| UCA-47 \| Release \|[^\n]+GUARD: tests\/unit\/key-documents\.test\.ts/m); });
});
