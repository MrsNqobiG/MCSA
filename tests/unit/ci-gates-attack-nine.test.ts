// Corrector B (gemini/ci-fix-tests, 19 Dec 2026): seeded tests for the nine gates that had none committed
// (ai-boundary, security-boundary, monitor-boundary, prefs-local, handover-drift, stpa-trace, type-ratchet, plan-tracker,
// crisis-override). The CI tester reported several of them "seeded and correctly RED" by hand; these make that a test.
// Same rules as tests/unit/ci-gates-attack.test.ts: every describe has CONTROLS (clean input is green; a shape the gate
// already catches is red AND the FAIL names the seed), so a red ATTACK means the gate passed broken input. A failing
// ATTACK is a finding (review/corrections-ci-tests.md): fix the gate, never weaken the test.
// Each sandbox holds the WHOLE real scripts/audit folder plus only the inputs the audit reads; the real tree is untouched.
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

function sandbox(audit: string, files: Record<string, string>, opts: { copy?: string[]; drop?: string[] } = {}): Run {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `gate-${audit}-`));
  try {
    fs.cpSync(path.join(root, 'scripts', 'audit'), path.join(dir, 'scripts', 'audit'), { recursive: true });
    for (const rel of opts.copy ?? []) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.cpSync(path.join(root, rel), path.join(dir, rel), { recursive: true });
    }
    for (const [rel, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), text);
    }
    for (const rel of opts.drop ?? []) fs.rmSync(path.join(dir, rel), { force: true });
    const r = spawnSync(process.execPath, [path.join(dir, 'scripts', 'audit', `${audit}.mjs`)], { cwd: dir, encoding: 'utf8', timeout: 120_000 });
    return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const Z = (n: number) => '0'.repeat(n);

// ---------------------------------------------------------------------------------------------------------------
describe('ai-boundary — seeded AI reaching beyond the moderator assistant', () => {
  const ASSIST = 'src/lib/server/ai/moderation-assist.ts';
  const BASE = {
    [ASSIST]: "import { presortWith } from '../lexicon';\nexport const assist = (t: string) => presortWith(t);\n",
    'src/routes/moderate/+page.server.ts': "import { assist } from '$lib/server/ai/moderation-assist';\nexport const load = () => ({ a: assist });\n",
    'src/lib/server/triage.ts': 'export const tier = () => 1;\n'
  };
  const SDK = '@anthropic-ai' + '/sdk';
  const run = (files: Record<string, string> = {}, drop: string[] = []) => sandbox('ai-boundary', { ...BASE, ...files }, { drop });
  it('CONTROL: clean passes', () => green(run()));
  it('CONTROL: an AI client imported outside the AI folder fails', () =>
    red(run({ 'src/lib/server/triage.ts': `import Anthropic from '${SDK}';\nexport const tier = () => new Anthropic();\n` }), 'src/lib/server/triage.ts'));
  it('CONTROL: a page other than /moderate importing the AI folder fails', () =>
    red(run({ 'src/routes/feed/+page.server.ts': "import { assist } from '$lib/server/ai/moderation-assist';\nexport const load = () => ({ assist });\n" }), 'src/routes/feed/+page.server.ts'));
  it('CONTROL: the AI folder importing the triage code fails', () =>
    red(run({ 'src/lib/server/ai/x.ts': "import { tier } from '../triage';\nexport const x = tier;\n" }), 'src/lib/server/ai/x.ts'));
  it('CONTROL: the assistant without the keyword pre-sort fails', () =>
    red(run({ [ASSIST]: 'export const assist = (t: string) => t;\n' }), 'pre-sort'));
  it('ATTACK: a dynamic import() of an AI client on the crisis path fails (only `from` imports are matched)', () =>
    red(run({ 'src/lib/server/triage.ts': `export const tier = async () => { const { default: A } = await import('${SDK}'); return new A(); };\n` }), 'src/lib/server/triage.ts'));
  it('ATTACK: an AI client imported in a .mjs file under src/ fails (.mjs is never read)', () =>
    red(run({ 'src/lib/server/triage-helper.mjs': `import Anthropic from '${SDK}';\nexport const c = new Anthropic();\n` }), 'triage-helper.mjs'));
  it('ATTACK: a direct HTTP call to a model API from the crisis path fails (no SDK import is needed to use AI)', () =>
    red(run({ 'src/lib/server/triage.ts': "export const tier = (t: string) => fetch('https://api.anthropic.com/v1/messages', { method: 'POST', body: t });\n" }), 'src/lib/server/triage.ts'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('security-boundary — seeded security-folder overreach', () => {
  const S = 'src/lib/server/security';
  const BASE = {
    [`${S}/iforest.js`]: 'export const score = () => 0;\n',
    [`${S}/watch.ts`]: "import { score } from './iforest';\nexport const watch = score;\n",
    [`${S}/lockdown.ts`]: "import { getPool } from '../db';\nexport const lock = () => getPool('operational').query('UPDATE operational.accounts SET held = true WHERE id = $1');\n",
    [`${S}/evidence.ts`]: 'export const evidence = 1;\n',
    'src/lib/server/decrypt-guard.ts': "import { lock } from './security/lockdown';\nexport const guard = lock;\n",
    'src/routes/admin/+page.server.ts': "import { watch } from '$lib/server/security/watch';\nexport const load = () => ({ watch });\n"
  };
  const run = (files: Record<string, string> = {}, drop: string[] = []) => sandbox('security-boundary', { ...BASE, ...files }, { drop });
  it('CONTROL: clean passes', () => green(run()));
  it('CONTROL: the security folder using the clinical store fails', () =>
    red(run({ [`${S}/watch.ts`]: "import { getPool } from '../db';\nexport const watch = () => getPool('clinical').query('SELECT 1');\n" }), `${S}/watch.ts`, 'clinical'));
  it('CONTROL: a member page importing the security folder fails', () =>
    red(run({ 'src/routes/feed/+page.server.ts': "import { watch } from '$lib/server/security/watch';\nexport const load = () => ({ watch });\n" }), 'src/routes/feed/+page.server.ts'));
  it('CONTROL: code that acts reaching the learned model fails', () =>
    red(run({ [`${S}/lockdown.ts`]: "import { score } from './iforest';\nexport const lock = score;\n" }), 'lockdown', 'learned model'));
  it('CONTROL: a missing model file fails (the audit would check nothing)', () => red(run({}, [`${S}/iforest.js`]), 'iforest'));
  it('ATTACK: getPool with a template literal (`clinical`) fails (only quoted names are matched)', () =>
    red(run({ [`${S}/watch.ts`]: "import { getPool } from '../db';\nexport const watch = () => getPool(`clinical`).query('SELECT 1');\n" }), `${S}/watch.ts`));
});

// ---------------------------------------------------------------------------------------------------------------
describe('monitor-boundary — seeded monitor reaching content', () => {
  const BASE = {
    'src/lib/server/monitor.ts': "import { getPool } from './db';\nexport const q = () => getPool('monitor').query('SELECT count(*) FROM monitor.incidents');\n",
    'src/lib/server/monitor-core.js': 'export const check = (n) => (n > 1 ? { failures: n } : null);\n',
    'src/lib/server/metrics.ts': 'export const metrics = 1;\n'
  };
  const run = (files: Record<string, string> = {}) => sandbox('monitor-boundary', { ...BASE, ...files });
  it('CONTROL: clean passes', () => green(run()));
  it('CONTROL: the monitor importing the decrypt path fails', () =>
    red(run({ 'src/lib/server/monitor.ts': "import { decryptField } from '$lib/server/crypto';\nexport const q = decryptField;\n" }), 'src/lib/server/monitor.ts'));
  it('CONTROL: the monitor connecting with the clinical credential fails', () =>
    red(run({ 'src/lib/server/monitor.ts': "import { getPool } from './db';\nexport const q = () => getPool('clinical').query('SELECT count(*) FROM monitor.incidents');\n" }), '"clinical" credential'));
  it('CONTROL: the monitor writing outside its schema fails', () =>
    red(run({ 'src/lib/server/monitor.ts': "import { getPool } from './db';\nexport const q = () => getPool('monitor').query('INSERT INTO operational.notes (x) VALUES (1)');\n" }), 'operational.notes'));
  it('CONTROL: an alert key that is not whitelisted fails', () =>
    red(run({ 'src/lib/server/monitor-core.js': 'export const check = (n, a) => (n > 1 ? { failures: n, accountRef: a } : null);\n' }), 'accountRef'));
  it('ATTACK: the monitor reaching the decrypt path through a helper file it imports fails (only 3 named files are read)', () =>
    red(run({
      'src/lib/server/monitor.ts': "import { peek } from './monitor-helpers';\nexport const q = peek;\n",
      'src/lib/server/monitor-helpers.ts': "import { decryptField } from './crypto';\nexport const peek = (x: string) => decryptField(x);\n"
    }), 'monitor'));
  it('ATTACK: SQL in a double-quoted string that reads a content column fails (only `…` and \'…\' SQL is parsed)', () =>
    red(run({ 'src/lib/server/monitor.ts': 'import { getPool } from \'./db\';\nexport const q = () => getPool(\'monitor\').query("SELECT body FROM monitor.incidents");\n' }), 'src/lib/server/monitor.ts'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('prefs-local — seeded accessibility preferences reaching the server', () => {
  const BASE = { 'src/lib/server/a.ts': 'export const a = 1;\n', 'db/migrations/0001_x.sql': 'CREATE TABLE operational.x (id int);\n' };
  const run = (files: Record<string, string> = {}) => sandbox('prefs-local', { ...BASE, ...files });
  it('CONTROL: clean passes', () => green(run()));
  it('CONTROL: a server file naming reducedMotion fails', () =>
    red(run({ 'src/lib/server/a.ts': 'export const save = (p: { reducedMotion: boolean }) => p;\n' }), 'src/lib/server/a.ts', 'reducedMotion'));
  it('CONTROL: an API route naming highContrast fails', () =>
    red(run({ 'src/routes/api/prefs/+server.ts': 'export const POST = async ({ request }) => (await request.json()).highContrast;\n' }), 'src/routes/api/prefs/+server.ts'));
  it('ATTACK: a migration adding a snake_case column (reduced_motion) fails (the key list is camelCase only)', () =>
    red(run({ 'db/migrations/0099_prefs.sql': 'ALTER TABLE operational.accounts ADD COLUMN reduced_motion boolean;\n' }), '0099_prefs.sql'));
  it('ATTACK: a page form action (not under routes/api) reading reducedMotion fails (+page.server.ts is out of scope)', () =>
    red(run({ 'src/routes/settings/+page.server.ts': "export const actions = { default: async ({ request }) => (await request.formData()).get('reducedMotion') };\n" }), 'src/routes/settings/+page.server.ts'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('handover-drift — seeded handover commands that do not resolve', () => {
  const PKG = JSON.stringify({ scripts: { build: 'vite build', gen: 'node tools/gen.mjs' }, devDependencies: { vitest: '5.0.1' } });
  const doc = (...blocks: string[]) => '# Handover\n\n' + blocks.map((b) => '```bash\n' + b + '\n```\n').join('\n');
  const run = (handover: string) => sandbox('handover-drift', { 'package.json': PKG, 'docs/HANDOVER.md': handover, 'tools/gen.mjs': '' });
  it('CONTROL: clean passes', () => green(run(doc('npm ci', 'npm run build', 'node tools/gen.mjs', 'npx vitest run', 'git status'))));
  it('CONTROL: an npm script that does not exist fails', () => red(run(doc('npm run nope')), 'nope'));
  it('CONTROL: a node file that does not exist fails', () => red(run(doc('node tools/missing.mjs')), 'tools/missing.mjs'));
  it('CONTROL: an unrecognised command fails', () => red(run(doc('curl -fsS example.invalid')), 'unrecognised'));
  it('ATTACK: a broken command on the SECOND line of a block fails (only the first word of each block is read)', () =>
    red(run(doc('npm ci\nnpm run nope')), 'nope'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('stpa-trace — seeded unsafe control actions without a guard', () => {
  const DOC = 'docs/safety/stpa-crisis-path.md';
  const row = (n: number, last: string) => `| UCA-${n} | a synthetic unsafe control action | ${last} |`;
  const table = (rows: string[]) => `# STPA\n\n| ID | UCA | Guard |\n|---|---|---|\n${rows.join('\n')}\n`;
  const ten = (over: Record<number, string> = {}) => Array.from({ length: 10 }, (_, i) => row(i + 1, over[i + 1] ?? 'GUARD: `tests/unit/guard.test.ts`'));
  const run = (rows: string[]) => sandbox('stpa-trace', { [DOC]: table(rows), 'tests/unit/guard.test.ts': '', 'review/open.md': '' });
  it('CONTROL: clean passes (10 guarded rows)', () => green(run(ten())));
  it('CONTROL: a row with no GUARD and no OPEN fails', () => red(run(ten({ 3: 'nothing yet' })), 'UCA-3'));
  it('CONTROL: a GUARD naming a missing file fails', () => red(run(ten({ 4: 'GUARD: `tests/unit/gone.test.ts`' })), 'UCA-4', 'gone.test.ts'));
  it('CONTROL: a row listed twice fails', () => red(run([...ten(), row(1, 'GUARD: `tests/unit/guard.test.ts`')]), 'UCA-1', 'twice'));
  it('CONTROL: fewer than 10 rows fails (the table did not parse)', () => red(run(ten().slice(0, 9)), 'did not parse'));
  it('ATTACK: a GUARD naming the STPA document itself fails (a hazard cannot be guarded by the table that lists it)', () =>
    red(run(ten({ 5: `GUARD: \`${DOC}\`` })), 'UCA-5'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('type-ratchet — seeded type regressions (svelte-check STUBBED; the any/handler counters are the real audit)', () => {
  // svelte-check over a sandbox would need the whole project. The stub prints svelte-check's machine format; what the
  // audit does with it, and its own walk of src for `any` and unvalidated handlers, run for real.
  const stub = (errors: string[] = [], completed = true) =>
    `process.stdout.write(${JSON.stringify(errors.map((f) => `1 ERROR "${f}" 1:1 "synthetic"`).join('\n') + (completed ? '\n1 COMPLETED 1 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS\n' : '\n'))});\n`;
  const BASELINE = JSON.stringify({ svelteCheck: { src: 0, tests: 0, tools: 0, other: 0 }, explicitAny: 0, unvalidatedHandlers: 0 });
  const run = (files: Record<string, string> = {}, sc = stub()) =>
    sandbox('type-ratchet', { 'node_modules/svelte-check/bin/svelte-check': sc, 'config/type-baseline.json': BASELINE, 'src/lib/a.ts': 'export const a: number = 1;\n', ...files });
  it('the stub speaks the machine format of the installed svelte-check (a pin: re-check the stub when it changes)', () => {
    const v = JSON.parse(fs.readFileSync(path.join(root, 'node_modules', 'svelte-check', 'package.json'), 'utf8')).version;
    expect(v).toMatch(/^4\./);
  });
  it('CONTROL: clean passes', () => green(run()));
  it('CONTROL: svelte-check that never completes fails', () => red(run({}, stub([], false)), 'did not complete'));
  it('CONTROL: a new svelte-check error in src fails', () => red(run({}, stub(['src/lib/a.ts'])), 'errors in src'));
  it('CONTROL: a new `: any` fails', () => red(run({ 'src/lib/a.ts': 'export const a: any = 1;\n' }), 'explicit any'));
  it('CONTROL: a POST handler reading a body with no schema fails', () =>
    red(run({ 'src/routes/api/x/+server.ts': 'export const POST = async ({ request }) => new Response((await request.json()).a);\n' }), 'src/routes/api/x/+server.ts'));
  it('ATTACK: `Record<string, any>` fails (only `: any`, `as any`, `<any>`, `any[]` are counted)', () =>
    red(run({ 'src/lib/a.ts': 'export const a: Record<string, any> = {};\n' }), 'explicit any'));
  it('ATTACK: a handler whose only ".parse(" is JSON.parse fails (it counts as "validated")', () =>
    red(run({ 'src/routes/api/x/+server.ts': 'export const POST = async ({ request }) => new Response(JSON.parse(await request.text()).a);\n' }), 'src/routes/api/x/+server.ts'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('plan-tracker — seeded register damage', () => {
  const rows = (over: (r: Record<string, unknown>, i: number) => Record<string, unknown> = (r) => r) =>
    Array.from({ length: 337 }, (_, i) => over({ id: `S-${String(i + 1).padStart(3, '0')}`, status: 'todo', phase: 'p1' }, i));
  const run = (rs: unknown[]) => sandbox('plan-tracker', { 'config/plan-tracker.v0.json': JSON.stringify({ rows: rs }), 'tests/unit/proof.test.ts': '' });
  it('CONTROL: 337 todo rows pass', () => green(run(rows())));
  it('CONTROL: a dropped row fails', () => red(run(rows().slice(1)), '336 of 337'));
  it('CONTROL: a done row with no evidence fails', () => red(run(rows((r, i) => (i === 0 ? { ...r, status: 'done' } : r))), 'S-001', 'no evidence'));
  it('CONTROL: a done row with missing evidence fails', () =>
    red(run(rows((r, i) => (i === 0 ? { ...r, status: 'done', evidence: ['tests/unit/gone.test.ts'] } : r))), 'S-001', 'gone.test.ts'));
  it('CONTROL: an unknown status fails', () => red(run(rows((r, i) => (i === 2 ? { ...r, status: 'finished' } : r))), 'S-003'));
  it('CONTROL: a do-not-build row marked todo fails', () => red(run(rows((r, i) => (i === 3 ? { ...r, phase: 'never' } : r))), 'S-004'));
  it('CONTROL: real evidence passes', () => green(run(rows((r, i) => (i === 0 ? { ...r, status: 'done', evidence: ['tests/unit/proof.test.ts'] } : r)))));
  it('ATTACK: 337 copies of one id fail (the count is of rows, not of distinct ids)', () =>
    red(run(rows((r) => ({ ...r, id: 'S-001' })))));
  it('ATTACK: "done" with evidence "." (the repository root, a directory) fails', () =>
    red(run(rows((r, i) => (i === 0 ? { ...r, status: 'done', evidence: ['.'] } : r))), 'S-001'));
});

// ---------------------------------------------------------------------------------------------------------------
describe('crisis-override — seeded label overrides that reach a number (real generator, in a sandbox)', () => {
  const OV = 'docs/extracted/overrides/crisis-lines.override.json';
  const COPY = ['tools/gen-crisis-card.mjs', 'tools/palette.mjs', 'docs/extracted/crisis-lines.json', 'docs/extracted/lang.json', 'docs/extracted/tokens.json',
    'docs/extracted/overrides', 'config/gbv.v0.json', 'docs/converted/MCSA-Master-Decision-Record.md', 'docs/ManCaveSA-Loop3-Existing-Solutions.md',
    'src/lib/generated/i18n.data.json', 'src/lib/generated/crisis-card.html', 'static/help-card.html'].filter((p) => fs.existsSync(path.join(root, p)));
  const real = JSON.parse(fs.readFileSync(path.join(root, OV), 'utf8'));
  const label = real.overrides.findIndex((o: { withdraw?: boolean; field?: string }) => o.withdraw !== true && o.field === 'what');
  const run = (mutate: (o: { overrides: Record<string, unknown>[] }) => void = () => {}) => {
    const x = structuredClone(real); mutate(x);
    return sandbox('crisis-override', { [OV]: JSON.stringify(x, null, 2) }, { copy: COPY });
  };
  it('fixture sanity: the real override file holds a "what" label override', () => expect(label).toBeGreaterThanOrEqual(0));
  it('CONTROL: the real override file passes', () => green(run()));
  it('CONTROL: a real override that touches "number" fails', () => red(run((x) => { x.overrides[label].field = 'number'; }), 'touches "number"'));
  it('CONTROL: a real override with no verifiedBy fails', () => red(run((x) => { delete x.overrides[label].verifiedBy; }), 'lacks verifiedBy'));
  it('CONTROL: a withdrawal that also carries a value fails', () =>
    red(run((x) => { x.overrides.push({ match: x.overrides[label].match, withdraw: true, value: 'x', failedCheckBy: 'b', failedCheckOn: '2026-12-01', source: 's', reason: 'r' }); }), 'withdrawal'));
  it('ATTACK: a number written into the words with dots (0.0.0…) fails (the words check only catches digits run with spaces/dashes)', () =>
    red(run((x) => { x.overrides[label].value = `Call ${Z(10).split('').join('.')} instead.`; })));
});
