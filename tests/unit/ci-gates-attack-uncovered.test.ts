// Corrector B (gemini/ci-fix-tests, 19 Dec 2026): seeds for the three gates the CI tester left unseeded
// (review/findings-ci.md "Not seeded": i18n-coverage, screen-parity, extraction-accuracy).
// Same rules as tests/unit/ci-gates-attack.test.ts: every describe has CONTROLS (clean input is green, a shape the gate
// already catches is red AND names the seed), so a red ATTACK below means the gate passed broken input.
// A failing ATTACK is a finding for corrector A (review/corrections-ci-tests.md): fix the gate, never weaken the test.
// Every number seeded here is built at run time from zeros: synthetic, never a real line.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(__dirname, '..', '..');
type Run = { status: number | null; out: string };
const CRASH = /^\s+at .+:\d+:\d+\)?$|^(?:Type|Reference|Syntax|Range)Error\b|node:internal\//m;
const red = (r: Run, ...needles: string[]) => {
  expect(r.status, r.out).toBe(1);
  expect(r.out, 'the audit crashed: a crash is not a gate verdict').not.toMatch(CRASH);
  expect(r.out, 'no FAIL line from the gate itself').toMatch(/FAIL/);
  for (const n of needles) expect(r.out, `the FAIL does not name the seed (${n})`).toContain(n);
};
const green = (r: Run) => {
  expect(r.status, r.out).toBe(0);
  expect(r.out).not.toMatch(CRASH);
};

/** Copy one real audit into a fresh sandbox with copies of the real inputs it reads, overwrite some, run it. */
function sandbox(audit: string, copy: string[], files: Record<string, string>): Run {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `gate-${audit}-`));
  try {
    fs.mkdirSync(path.join(dir, 'scripts', 'audit'), { recursive: true });
    // corrector A's note 1: copy the whole audit folder, so an audit may share a helper (scripts/audit/lib/) and still
    // run here as it runs in CI; copying one file made a helper-using audit crash in the CONTROL instead of judging the seed
    fs.cpSync(path.join(root, 'scripts', 'audit'), path.join(dir, 'scripts', 'audit'), { recursive: true });
    for (const rel of copy) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.cpSync(path.join(root, rel), path.join(dir, rel), { recursive: true });
    }
    for (const [rel, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), text);
    }
    const r = spawnSync(process.execPath, [path.join(dir, 'scripts', 'audit', `${audit}.mjs`)], { cwd: dir, encoding: 'utf8' });
    return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------------------------------------------
describe('i18n-coverage — seeded language-data violations (on a copy of the real generated data)', () => {
  const DATA = 'src/lib/generated/i18n.data.json';
  const CARD = 'src/lib/generated/crisis-card.html';
  const realData = fs.readFileSync(path.join(root, DATA), 'utf8');
  const realCard = fs.readFileSync(path.join(root, CARD), 'utf8');
  const d = () => JSON.parse(realData);
  const run = (data: unknown, card = realCard) => sandbox('i18n-coverage', [], { [DATA]: JSON.stringify(data), [CARD]: card });
  // the first non-English locale that has a translated crisis string (isiZulu on 19 Dec); found, not assumed
  const LOC = (() => {
    const x = d();
    const id = x.locales.map((l: { id: string }) => l.id).find((id: string) => id !== 'EN' && x.crisisKeys.some((k: string) => x.strings[id]?.[k]));
    return { id: id as string, key: x.crisisKeys.find((k: string) => x.strings[id]?.[k]) as string };
  })();

  it('fixture sanity: a non-English locale with a translated, UNREVIEWED crisis string exists', () => {
    expect(LOC.id).toBeTruthy();
    expect(d().strings[LOC.id][LOC.key].review).toBe('UNREVIEWED');
  });
  it('CONTROL: the real generated data and card pass', () => green(run(d())));
  it('CONTROL: a translation with no recorded source fails', () => {
    const x = d(); delete x.strings[LOC.id][LOC.key].source;
    red(run(x), `${LOC.id}.${LOC.key}`, 'no recorded source');
  });
  it('CONTROL: an incomplete language that is not flagged incomplete fails (silent fallback)', () => {
    const x = d(); const gone = x.incomplete[0]; x.incomplete = x.incomplete.slice(1);
    red(run(x), gone, 'silent fallback');
  });
  it('CONTROL: an unreviewed crisis string displayed without its marker fails', () => {
    const x = d(); x.strings[LOC.id][LOC.key].display = x.strings[LOC.id][LOC.key].value;
    red(run(x), `${LOC.id}.${LOC.key}`, 'without its marker');
  });
  it('CONTROL: a help card that lacks the locale line as displayed fails', () => {
    const shown = d().strings[LOC.id].help.display;
    expect(realCard).toContain(shown);
    red(run(d(), realCard.split(shown).join('')), 'help card is missing');
  });
  it('ATTACK: an unreviewed crisis string whose display is a DIFFERENT sentence (+ marker) fails (only endsWith(marker) is checked)', () => {
    const x = d(); x.strings[LOC.id][LOC.key].display = 'A synthetic sentence nobody supplied' + x.unreviewedMark;
    red(run(x), `${LOC.id}.${LOC.key}`);
  });
  it('ATTACK: a crisis string marked REVIEWED with no reviewedBy / reviewedOn fails (it is then shown with no marker)', () => {
    const x = d(); const s = x.strings[LOC.id][LOC.key];
    s.review = 'REVIEWED'; s.reviewedBy = null; s.reviewedOn = null; s.display = s.value;
    red(run(x), `${LOC.id}.${LOC.key}`);
  });
});

// ---------------------------------------------------------------------------------------------------------------
describe('screen-parity — seeded missing routes and tests', () => {
  const index = JSON.parse(fs.readFileSync(path.join(root, 'docs/extracted/screen-index.json'), 'utf8'));
  const screens = index.screens as { code: string; stateId: string | null }[];
  const COPY = ['docs/extracted/screen-index.json', 'src/lib/mockup/logic.js', 'BUILD_LEDGER.md'];
  const visit = (s: { stateId: string | null }) => (!s.stateId ? 'dm=locked' : ['checkin', 'sticker'].includes(s.stateId) ? `overlay=${s.stateId}` : `screen=${s.stateId}`);
  const e2e = (list = screens, extra = '') => `// synthetic visit list\n${list.map((s) => `test('${s.code}', () => go('/?${visit(s)}'));`).join('\n')}\n${extra}`;
  const run = (files: Record<string, string>, withRealE2e = false) => sandbox('screen-parity', withRealE2e ? [...COPY, 'tests/e2e'] : COPY, files);
  // a routed screen whose id appears nowhere else in logic.js, so removing its tuple removes its route
  const logic = fs.readFileSync(path.join(root, 'src/lib/mockup/logic.js'), 'utf8');
  const victim = screens.find((s) => s.stateId && !['checkin', 'sticker'].includes(s.stateId) && logic.match(new RegExp(`\\[['"]${s.code}['"],\\s*['"]${s.stateId}['"],`)))!;

  it('fixture sanity: 40 reconciled screens, and a routable victim screen exists', () => {
    expect(screens).toHaveLength(40);
    expect(victim).toBeTruthy();
  });
  it('CONTROL: the real tree (real logic.js and the real tests/e2e) passes', () => green(run({}, true)));
  it('CONTROL: a synthetic e2e list that visits every screen passes', () => green(run({ 'tests/e2e/visit.spec.ts': e2e() })));
  it("CONTROL: a screen whose route tuple is removed from logic.js fails, against the real tests/e2e", () => {
    const cut = logic.replace(new RegExp(`\\[['"]${victim.code}['"],\\s*['"]${victim.stateId}['"],`), "['ZZ9', 'zzGone',");
    expect(cut).not.toBe(logic);
    red(run({ 'src/lib/mockup/logic.js': cut }, true), `${victim.code}: no route`);
  });
  it('CONTROL: a screen no e2e test visits fails', () =>
    red(run({ 'tests/e2e/visit.spec.ts': e2e(screens.filter((s) => s !== victim)) }), `${victim.code}: no e2e test visits it`));
  it('ATTACK: a screen named only inside a comment ("// TODO screen=<id>") is not "visited" and fails', () =>
    red(run({ 'tests/e2e/visit.spec.ts': e2e(screens.filter((s) => s !== victim), `// TODO: visit ${visit(victim)} once it renders\n`) }), victim.code));
  it('ATTACK: a screen index with zero screens fails (an empty list is never a pass; CLAUDE.md §3 reconciles 40)', () =>
    red(run({ 'docs/extracted/screen-index.json': JSON.stringify({ ...index, screens: [] }), 'tests/e2e/visit.spec.ts': e2e() })));
});

// ---------------------------------------------------------------------------------------------------------------
describe('extraction-accuracy — seeded directory publication violations (real audit, DIRECTORY_DATA_DIR fixture)', () => {
  const Z = (n: number) => '0'.repeat(n);
  const A = Z(10), B = Z(3) + ' ' + Z(3) + ' ' + Z(4) + ' '; // two distinct synthetic number strings, zeros only
  const empty = { value: null, confidence: null, rule: null, raw: null };
  const record = (id: string, numbers: string[]) => ({
    id, organisation: 'Synthetic Centre', contactNumbers: numbers.map((value) => ({ kind: 'voice', value, confidence: 0.95, rule: 'tel-link' })),
    province: empty, languages: empty, cost: empty, hours: empty, walkInOrReferral: empty
  });
  const dial = (recordId: string, value: string) => ({ recordId, field: 'number:voice', extractedValue: value, dialled: true, verdict: 'correct', confidence: 0.95, secondsSpent: null });
  const pub = (id: string, numbers: string[], fields: Record<string, { state: string }> = {}) => ({
    id, status: 'human-verified', numberState: numbers.length ? 'dialled' : 'not-dialled', fields,
    numbers: numbers.map((value) => ({ value, dialledBy: 'AB', dialledOn: '2026-12-01' }))
  });
  function run(records: unknown[], verified: unknown[], published: unknown[]): Run {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-extraction-'));
    try {
      fs.writeFileSync(path.join(dir, 'records.json'), JSON.stringify(records));
      fs.writeFileSync(path.join(dir, 'verified.json'), JSON.stringify(verified));
      fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify(published));
      const env = { PATH: process.env.PATH ?? '', DIRECTORY_DATA_DIR: dir, DIRECTORY_REPORT_DIR: dir }; // reports go to the temp dir, never docs/demo
      const r = spawnSync(process.execPath, [path.join(root, 'scripts/audit/extraction-accuracy.mjs')], { cwd: root, env, encoding: 'utf8' });
      return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  it('CONTROL: one record, its one number dialled and verified correct, published — passes', () =>
    green(run([record('syn-a', [A])], [dial('syn-a', A)], [pub('syn-a', [A])])));
  it('CONTROL: a published number with no recorded dial fails', () =>
    red(run([record('syn-a', [A])], [], [pub('syn-a', [A])]), 'syn-a', 'without a recorded human dial'));
  it('CONTROL: a published record that was never extracted fails', () =>
    red(run([], [], [pub('syn-hand', [])]), 'syn-hand', 'never extracted'));
  it('CONTROL: an auto-accepted field while no threshold is set fails', () =>
    red(run([record('syn-a', [])], [], [pub('syn-a', [], { cost: { state: 'auto-accepted' } })]), 'syn-a.cost', 'auto-accepted outside'));
  it('ATTACK: a second published number that no human dialled (only the first was) fails — the dial is checked per record, not per number', () =>
    red(run([record('syn-a', [A, B])], [dial('syn-a', A)], [pub('syn-a', [A, B])]), 'syn-a'));
  it('ATTACK: a published number whose digits differ from the number that was dialled fails', () =>
    red(run([record('syn-a', [A])], [dial('syn-a', A)], [pub('syn-a', [Z(5)])]), 'syn-a'));
});
