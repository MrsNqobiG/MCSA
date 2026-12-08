#!/usr/bin/env node
// L654 (gate 4: the sign-off sheet said it was "copied by script", and no script existed). Writes
// docs/review/copy-for-clinician-2026-11-29.md from the words actually in the build, and the real longest wait.
// `node tools/copy-for-clinician.mjs --check` fails if the committed sheet differs (tests/unit/copy-for-clinician.test.ts).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'review', 'copy-for-clinician-2026-11-29.md');
const app = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'MockupApp.svelte'), 'utf8');
const settings = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'screens', 'SettingsScreen.svelte'), 'utf8');
const retry = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'crisis-retry.v0.json'), 'utf8'));
// L402 gate 8 (#19/#33): the delete and help lines that live in config, and the Keep-my-account lines in wire.js
const overrides = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'copy-overrides.v0.json'), 'utf8'));
const wireSrc = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'mockup-runtime', 'wire.js'), 'utf8');
const konst = (n) => {
  const m = app.match(new RegExp(`const ${n} = '((?:[^'\\\\]|\\\\.)*)';`));
  if (!m) throw new Error(`copy-for-clinician: ${n} not found in MockupApp.svelte`);
  return m[1].replace(/\\'/g, "'");
};
const num = (n) => { const m = app.match(new RegExp(`const ${n} = (\\d+);`)); if (!m) throw new Error(`copy-for-clinician: ${n} not a number`); return Number(m[1]); };
const oneWait = retry.attemptTimeoutMs + 1000 + num('HELP_FLUSH_WAIT_MS');
// the longest he can wait in all: the first wait, then his "Try once more" (the same again), then one try of other kept
// writes (a consent change or check-in, HELP_FLUSH_WAIT_MS), then the sign-out call's own limit (api() in MockupApp.svelte)
// and one re-check of /api/me when that answer is lost (gate 6: the other-writes try was left out before)
const apiMs = Number(app.match(/setTimeout\(\(\) => ctrl\.abort\(\), (\d+)\)/)?.[1] ?? NaN);
if (!Number.isFinite(apiMs)) throw new Error('copy-for-clinician: the api() time limit was not found');
const allMs = 2 * oneWait + num('HELP_FLUSH_WAIT_MS') + 2 * apiMs;
const rows = [
  ['HELP_FIRST_WAITING', 'Log-out or deletion tapped while a help request has not been sent yet (heading "One moment.")'],
  ['HELP_FIRST_ASK', 'The phone cannot read its own storage, so it asks (heading "Before you log out"; also in the delete confirmation)'],
  ['HELP_FIRST_HELD_KEPT', 'Not sent yet, kept on this phone; he has not been logged out (heading "Not logged out."). {from} is " from today at 21:40" or a date (operator 1 Dec: "wait and date them")'],
  ['HELP_FIRST_HELD_TRYING', 'Not sent yet, not kept, still being tried; he has not been logged out'],
  ['HELP_FIRST_UNSURE', 'He said he asked for help, and the phone still cannot tell whether it was sent'],
  ['HELP_FIRST_TRYING', 'He tapped "Try once more, then log out" (heading "One moment.")'],
  ['HELP_FIRST_LATE', 'The request was sent while the panel was open (heading "Help request sent.")'],
  ['HELP_STOPPED_LATER', 'The request ended unsent while the panel was open (refused, or not kept and every attempt spent)'],
  ['HELP_NOT_SENT_OUT_LINE', 'Logged out after "Try once more" (or after "not sent"), and the request did not go (heading "Signed out.")'],
  ['HELP_SENT_ANON_LINE', 'He started a request while his log-out was ending the session; it went without his name (heading "Signed out.")'],
  ['HELP_FIRST_STOPPED', 'The request ended without being sent: refused, the consent question asked instead, or not kept and every attempt spent'],
  ['HELP_SENT_LINE', 'Logged out after his help request was sent first (heading "Signed out.")'],
  ['LOGOUT_UNSENT_LINE', 'Logged out while a privacy choice or check-in made with no signal had still not been sent'],
  ['HELP_FIRST_HELD_DELETE_KEPT', 'Deletion tapped: not sent yet, kept; nothing deleted (deletion waits, no "delete anyway"). {from} as above'],
  ['HELP_FIRST_HELD_DELETE_TRYING', 'Deletion tapped: not sent yet, not kept, still being tried; nothing deleted'],
  ['HELP_FIRST_UNSURE_DELETE', 'Deletion tapped: he said he asked for help, and the phone still cannot tell'],
  ['HELP_LATE_DELETE', 'The request was sent while the delete confirmation was open'],
  ['HELP_SENT_BEFORE_DELETE', 'Deletion finished after his help request was sent first'],
  ['HELP_NOT_SENT_BEFORE_DELETE', 'Deletion finished after his help request was refused (not sent), or one he started during the deletion did not go'],
  ['HELP_SENT_ANON_DURING_DELETE', 'Deletion finished; a request he started while the deletion was running went without his name'],
  ['HELP_STILL_KEPT_LINE', 'A log-out or deletion did not go through, and his help request is really kept on this phone'],
  ['SIGNOUT_NO_ANSWER_LINE', 'The sign-out got no readable answer, and a re-check could not tell (heading "Not signed out yet.")'],
  ['SIGNOUT_REFUSED_LINE', 'The server answered but could not sign him out (heading "Not signed out yet.")'],
  ['PRIVATE_CLEARED_LINE', 'Shown with one of the two lines above, when his journal and goals were cleared'],
  ['DELETE_NO_ANSWER_LINE', 'The deletion got no readable answer, and a re-check could not tell'],
  ['DELETE_REFUSED_LINE', 'The server answered but could not start the deletion'],
  ['WIPE_WARNING', 'In the delete confirmation, before he confirms'],
  ['PRIVATE_LEFT_LINE', 'A private wipe could not finish'],
  ['PRIVATE_STILL_LINE', 'He tapped "Clear them now" and it still could not finish']
];
const buttons = [
  ['Yes, I asked for help', 'on "Before you log out" and in the delete confirmation'], ['No, log me out', 'on "Before you log out"'],
  ['No, delete my data', 'in the delete confirmation, when the phone cannot tell'], ['Log out now', 'after "Help request sent."'],
  ['Stay logged in', 'on "Not logged out." and "Help request sent."'],
  ['Try once more, then log out: if it still cannot be sent, it will not be', 'on "Not logged out." (not sent yet, or cannot tell)'],
  ['Log out', 'on "Not logged out." after a refusal'], ['Keep my account', 'in the delete confirmation'],
  ['Go to the start', 'on "Signed out."'], ['Try again', 'on "Not signed out yet."'], ['Clear them now', 'when a private wipe could not finish']
];
for (const [b] of buttons) if (!app.includes(b)) throw new Error(`copy-for-clinician: button "${b}" is not in the build`);
const note = settings.match(/data-logout-note>([^<]*)</)?.[1];
if (!note) throw new Error('copy-for-clinician: the Settings note under Log out was not found');
const cell = (t) => t.replace(/\|/g, '\\|');
/** [section, key, when]: every CLINICIAN-marked entry in config/copy-overrides.v0.json must be listed here (checked below) */
const configRows = [
  ['overrides', 'privacyDeleteSub', 'Privacy screen, under "Delete your data"'],
  ['additions', 'deleteHeadline', 'Delete confirmation, first line'],
  ['additions', 'deleteKeepsHelpIfSent', 'Delete confirmation, after the list of what is removed (shown to every man)'],
  ['additions', 'deleteButton', 'Delete confirmation, the button that starts the deletion'],
  ['additions', 'deleteKeepsHelp', 'Deletion finished, after his help request was sent first'],
  ['overrides', 'yourRights', 'The privacy notice (A2), "Your rights": every new member reads and acknowledges it'],
  ['additions', 'ticketSending', 'Under the numbers on HELP, after "I\'m not safe": being sent'],
  ['additions', 'ticketQueued', 'Under the numbers: kept on this phone, not sent yet'],
  ['additions', 'ticketNotSaved', 'Under the numbers: not sent, and this phone could not keep it'],
  ['additions', 'ticketSignedOut', 'Under the numbers: not sent, he is signed out on this phone'],
  ['additions', 'ticketRefused', 'Under the numbers: the server refused it'],
  ['additions', 'ticketSentAnon', 'Under the numbers: sent without his name, because a log-out or deletion had just ended his session'],
  ['additions', 'askNowQuestion', 'Under the numbers, signed in with Crisis features off: the question'],
  ['additions', 'askNowYes', 'The same question: the Yes button'],
  ['additions', 'askNowNo', 'The same question: the No button']
];
const listed = new Set(configRows.map(([sec, k]) => `${sec}.${k}`));
for (const sec of ['overrides', 'additions']) for (const [k, v] of Object.entries(overrides[sec] ?? {}))
  if (JSON.stringify(v).includes('CLINICIAN') && !listed.has(`${sec}.${k}`)) throw new Error(`copy-for-clinician: ${sec}.${k} is marked CLINICIAN and is not on the sheet`);
const fromConfig = (sec, k) => { const v = overrides[sec]?.[k]?.value; if (typeof v !== 'string') throw new Error(`copy-for-clinician: ${sec}.${k} not found in config/copy-overrides.v0.json`); return v; };
const keepBlock = wireSrc.match(/const KEEP_LINES = \{([\s\S]*?)\n\};/)?.[1];
if (!keepBlock) throw new Error('copy-for-clinician: KEEP_LINES not found in wire.js');
const keepLines = [...keepBlock.matchAll(/^\s*(\w+): (?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/gm)].map((m) => [m[1], (m[2] ?? m[3]).replace(/\\'/g, "'")]);
if (keepLines.length < 5) throw new Error('copy-for-clinician: KEEP_LINES read short');
const out = [
  '# Wording for sign-off: log-out, deletion and a help request in flight',
  '',
  `GENERATED by \`tools/copy-for-clinician.mjs\` from \`src/lib/MockupApp.svelte\`, \`src/lib/screens/SettingsScreen.svelte\`, \`config/copy-overrides.v0.json\` (every line marked ⟦CLINICIAN⟧ there; the tool fails if one is missing) and \`src/lib/mockup-runtime/wire.js\` (Keep my account): the text below is exactly what a man reads in this build. Every line is ⟦COPY-UNREVIEWED⟧; every line that speaks about a help request is also ⟦CLINICIAN-UNSIGNED⟧ (the build marks them so beside each constant). Written by the build in plain crisis voice (no kasi), not by a clinician. No phone number appears here: each panel links to the help page.`,
  '',
  'For each: **OK**, or the words you want instead. Signed by: ________  Date: ________',
  '',
  '| # | When he sees it | The words | OK / change to |', '|---|---|---|---|',
  ...rows.map(([n, when], i) => `| ${i + 1} | ${cell(when)} | ${cell(konst(n))} | |`),
  '', '## Buttons', '', '| Words | Where | OK / change to |', '|---|---|---|',
  ...buttons.map(([b, w]) => `| ${cell(b)} | ${cell(w)} | |`),
  `| Note under Log out (Settings): ${cell(note)} | Settings | |`,
  '', '## Delete, privacy notice and the lines under the numbers (config)', '',
  '| # | When he sees it | The words | OK / change to |', '|---|---|---|---|',
  ...configRows.map(([sec, k, when], i) => `| C${i + 1} | ${cell(when)} | ${cell(fromConfig(sec, k))} | |`),
  '', '## Keep my account (Privacy screen, during the 30 days; operator 8 Dec "Build the cancel")', '',
  '| Server answer | The words | OK / change to |', '|---|---|---|',
  ...keepLines.map(([k, t]) => `| ${k} | ${cell(t)} | |`),
  '', '## Questions only a clinician can answer', '',
  '1. After his request is sent and he is logged out, the panel says this app cannot show him the team\'s answer on that phone. Is that the right thing to say at that moment, and in those words?',
  '2. When a help request has not been sent, he can choose "Try once more, then log out: if it still cannot be sent, it will not be" (operator, 30 Nov). Deletion has no such choice: it waits until the request is sent or refused. Are these the right words, and should the panel say more than "If you need someone now, please use a number on the help page."?',
  `3. Before a log-out or deletion, the phone waits for a help request that has not been sent: at most ${Math.round(oneWait / 1000)} seconds ("One moment."), then he is told. If he then taps "Try once more, then log out", the same wait comes again, then the sign-out itself: at most ${Math.round(allMs / 1000)} seconds in all before he is logged out. The numbers stay one tap away throughout. Are these waits acceptable, or should they be shorter?`,
  '4. When the phone could not keep his request and has stopped trying, or the server refused it, he reads "Your help request was not sent." and is pointed to the numbers; under the numbers he now reads "Your request did not reach the on-call team. Please call a number above now, or try again." (operator, 1 Dec). Are those the right words?',
  '5. A check-in kept on the phone with no signal can itself reach the on-call team (a heavy mood raises a request when it arrives). Today a log-out gives it one more try and, if it still cannot go, says only that "something you changed was not saved". Should a kept heavy check-in hold the log-out the way a help request does?',
  ''
].join('\n');
if (process.argv.includes('--check')) {
  const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (now !== out) { console.error('copy-for-clinician: the committed sheet differs from the build: run node tools/copy-for-clinician.mjs'); process.exit(1); }
  console.log('copy-for-clinician OK');
} else { fs.writeFileSync(OUT, out); console.log('copy-for-clinician: written'); }
