// CI tester (gemini/ci-tests, 19 Dec 2026): every static gate on gemini/ci-build, attacked with a seeded violation.
// Findings: review/findings-ci.md. Each describe has a CONTROL (the gate goes red on a shape it already catches, and
// green on clean input) so a red test below means the GATE passed broken input, not that this harness is broken.
// The audits read files relative to their own location, so each runs from a throwaway copy holding only the seed:
// the real tree is never touched. Every number seeded here is all zeros (synthetic, never a real line).
// A test that fails here is a finding: do not weaken it to make it pass; fix the gate (corrector A's lane).
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(__dirname, '..', '..');

/** Copy one audit into a fresh sandbox, write the given files, optionally git-track them, run it. */
function sandbox(audit: string, files: Record<string, string>, opts: { git?: boolean; copy?: string[]; args?: string[] } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `gate-${audit}-`));
  try {
    fs.mkdirSync(path.join(dir, 'scripts', 'audit'), { recursive: true });
    // corrector A's note 1: copy the whole audit folder, so an audit may share a helper (scripts/audit/lib/) and still
    // run here as it runs in CI; copying one file made a helper-using audit crash in the CONTROL instead of judging the seed
    fs.cpSync(path.join(root, 'scripts', 'audit'), path.join(dir, 'scripts', 'audit'), { recursive: true });
    for (const rel of opts.copy ?? []) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.cpSync(path.join(root, rel), path.join(dir, rel), { recursive: true });
    }
    for (const [rel, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), text);
    }
    if (opts.git) {
      const g = (...a: string[]) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
      g('init', '-q');
      g('add', '-A', '-f');
    }
    const r = spawnSync(process.execPath, [path.join(dir, 'scripts', 'audit', `${audit}.mjs`), ...(opts.args ?? [])], { cwd: dir, encoding: 'utf8' });
    return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
type Run = { status: number | null; out: string };
// Corrector B (gemini/ci-fix-tests): exit 1 alone is not a gate verdict. An uncaught exception in the audit also exits 1,
// so a CONTROL could "go red" on a crash and prove nothing. red() now needs the gate's own FAIL line, no Node stack
// trace, and (where given) the seeded file or id in the output, so the red is about the seed and not about the harness.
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

describe('harness self-test (corrector B): red() cannot be satisfied by a crash or a stranger', () => {
  it('a crash that exits 1 is not a red', () =>
    expect(() => red({ status: 1, out: 'TypeError: x is not a function\n    at file:///s/scripts/audit/a.mjs:9:3\n' })).toThrow(/crashed/));
  it('exit 1 with no FAIL line is not a red', () => expect(() => red({ status: 1, out: 'something went wrong' })).toThrow(/no FAIL line/));
  it('a FAIL about another file is not a red for this seed', () =>
    expect(() => red({ status: 1, out: 'secret-scan FAIL:\n  src/other.ts: suspicious' }, 'src/a.ts')).toThrow(/does not name the seed/));
  it('a real gate FAIL naming the seed is a red', () => red({ status: 1, out: 'secret-scan FAIL:\n  src/a.ts: suspicious' }, 'src/a.ts'));
});

// A synthetic credential-shaped value (not a real key of any service).
const FAKE = 'Zq8vR2mN7pL4xK9tWw';
// Seeded shapes are built at run time so this file never trips the real gates it tests (no-typed-numbers scans tests/).
const Z = (n: number) => '0'.repeat(n);
const PEM = '-----BEGIN ' + 'PRIVATE KEY-----';
const JWT = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxIn0', 'c2lnbmF0dXJlLXN5bnRoZXRpYw'].join('.');
const SPACED = `${Z(3)} ${Z(3)} ${Z(4)}`;

describe('secret-scan — seeded secrets', () => {
  const run = (files: Record<string, string>) => sandbox('secret-scan', { 'src/ok.ts': 'export const ok = 1;\n', ...files }, { git: true });
  it('CONTROL: clean passes', () => green(run({})));
  it('CONTROL: a named password literal in src/ fails', () => red(run({ 'src/a.ts': `const b = { password: '${FAKE}' };\n` }), 'src/a.ts'));
  it('a real secret after an allow-listed one in the same file fails (only the first match per pattern is checked)', () =>
    red(run({ 'src/a.ts': `const a = { password: 'change-me-please-123' };\nconst b = { password: '${FAKE}' };\n` })));
  it('a PKCS#8 private key ("BEGIN PRIVATE KEY") fails', () =>
    red(run({ 'config/k.pem': `${PEM}\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASC\n-----END PRIVATE KEY-----\n` })));
  it('a secret in tests/ fails (tests are not in CODE_DIRS)', () => red(run({ 'tests/a.ts': `const api_key = '${FAKE}';\n` })));
  it('a secret in a workflow fails (.github is not scanned)', () => red(run({ '.github/workflows/x.yml': `env:\n  API_KEY: '${FAKE}'\n` })));
  it('a tracked .env.production fails (only ".env" exactly is checked)', () => red(run({ '.env.production': `SESSION_SECRET=${FAKE}${FAKE}\n` })));
  it('a JWT-shaped token (dots) fails', () =>
    red(run({ 'src/a.ts': `const token = '${JWT}';\n` })));
  it('a GitHub-token-shaped literal under an innocent name fails', () => red(run({ 'src/a.ts': `const gh = 'ghp_${'Z'.repeat(36)}';\n` })));
});

describe('no-raw-html — seeded raw-HTML renders', () => {
  const run = (files: Record<string, string>) => sandbox('no-raw-html', { 'src/lib/A.svelte': '<p>{x}</p>\n', ...files });
  it('CONTROL: clean passes', () => green(run({})));
  it('CONTROL: {@html} fails', () => red(run({ 'src/lib/A.svelte': '<p>{@html x}</p>\n' }), 'src/lib/A.svelte'));
  it('innerHTML += fails', () => red(run({ 'src/lib/a.ts': 'export const f = (el, x) => { el.innerHTML += x; };\n' })));
  it('outerHTML = fails', () => red(run({ 'src/lib/a.ts': 'export const f = (el, x) => { el.outerHTML = x; };\n' })));
  it("el['innerHTML'] = fails", () => red(run({ 'src/lib/a.ts': "export const f = (el, x) => { el['innerHTML'] = x; };\n" })));
  it('createContextualFragment fails', () => red(run({ 'src/lib/a.ts': 'export const f = (x) => document.createRange().createContextualFragment(x);\n' })));
  it('iframe srcdoc from a variable fails', () => red(run({ 'src/lib/A.svelte': '<iframe title="t" srcdoc={x}></iframe>\n' })));
  it('innerHTML = in a .mjs under src/ fails', () => red(run({ 'src/lib/a.mjs': 'export const f = (el, x) => { el.innerHTML = x; };\n' })));
});

describe('no-typed-numbers — seeded phone-shaped literals (all zeros)', () => {
  const run = (files: Record<string, string>) => sandbox('no-typed-numbers', { 'src/lib/a.ts': 'export const a = 1;\n', ...files });
  it('CONTROL: clean passes', () => green(run({})));
  it('CONTROL: a spaced 3-3-4 number fails', () => red(run({ 'src/lib/a.ts': `export const n = '${SPACED}';\n` }), 'src/lib/a.ts:1'));
  it('CONTROL: a tel: link with 10 digits fails', () => red(run({ 'src/lib/A.svelte': `<a href="tel:${Z(10)}">x</a>\n` }), 'src/lib/A.svelte:1'));
  it('a contiguous 10-digit number fails', () => red(run({ 'src/lib/a.ts': `export const n = '${Z(10)}';\n` })));
  it('an international +27 number fails', () => red(run({ 'src/lib/a.ts': `export const n = '+27 ${Z(2)} ${Z(3)} ${Z(4)}';\n` })));
  it('a 5-digit short code outside tel: fails (the police and ambulance lines are this shape)', () =>
    red(run({ 'src/lib/a.ts': `export const line = { label: 'synthetic', number: '${Z(5)}' };\n` })));
  it('a hand-written file under src/lib/mockup/ fails (the whole folder is skipped as generated)', () =>
    red(run({ 'src/lib/mockup/hand.ts': `export const n = '${SPACED}';\n` })));
  it('a number in a YAML config fails', () => red(run({ 'config/x.yml': `n: '${SPACED}'\n` })));
});

describe('log-scan — seeded content-bearing log lines', () => {
  const run = (files: Record<string, string>) => sandbox('log-scan', { 'src/lib/server/a.ts': 'export const a = 1;\n', ...files });
  it('CONTROL: clean passes', () => green(run({})));
  it('CONTROL: console.log(body) fails', () => red(run({ 'src/lib/server/a.ts': 'export const f = (b) => console.log(b);\n' }), 'src/lib/server/a.ts'));
  it('console.trace(body) fails', () => red(run({ 'src/lib/server/a.ts': 'export const f = (b) => console.trace(b);\n' })));
  it('process.stdout.write(body) fails', () => red(run({ 'src/lib/server/a.ts': 'export const f = (b) => process.stdout.write(b);\n' })));
  it('a message body in the sanctioned logger\'s free-text msg fails (msg is never sanitised)', () =>
    red(run({ 'src/lib/server/a.ts': "import { log } from './log';\nexport const f = (post) => log.info('post saved: ' + post.body);\n" })));
  it('a message body in a whitelisted field ("reason") fails', () =>
    red(run({ 'src/lib/server/a.ts': "import { log } from './log';\nexport const f = (post) => log.info('post saved', { reason: post.body });\n" })));
});

describe('ratchet — seeded ledger defects with no GUARD line', () => {
  const run = (ledger: string) => sandbox('ratchet', { 'BUILD_LEDGER.md': `# Ledger\n\n${ledger}` });
  it('CONTROL: a guarded defect passes', () => green(run('## L1 — x\n**DEFECT:** the card lost a line.\nGUARD: `BUILD_LEDGER.md`\n')));
  it('CONTROL: a bold DEFECT with no GUARD fails', () => red(run('## L1 — x\n**DEFECT:** the card lost a line.\n'), 'L1'));
  it('an unbolded "DEFECT:" with no GUARD fails', () => red(run('## L1 — x\nDEFECT: the card lost a line.\n')));
  it('a defect under a ### L heading with no GUARD fails', () => red(run('### L1 — x\n**DEFECT:** the card lost a line.\n')));
  it('"GUARD: none possible —" with no reason fails', () => red(run('## L1 — x\n**DEFECT:** the card lost a line.\nGUARD: none possible —\n')));
  it('a GUARD line inside a code fence does not count', () =>
    red(run('## L1 — x\n**DEFECT:** the card lost a line.\n```\nGUARD: `BUILD_LEDGER.md`\n```\n')));
});

describe('ci-pins — seeded workflow violations', () => {
  const copy = ['.github/workflows', 'playwright.config.ts'];
  const run = (files: Record<string, string>) => sandbox('ci-pins', files, { copy });
  const HDR = 'name: x\non: { push: { branches: [main] } }\npermissions:\n  contents: read\njobs:\n  j:\n    runs-on: ubuntu-latest\n';
  it('CONTROL: the committed workflows pass', () => green(run({})));
  it('CONTROL: an action on a movable tag fails', () => red(run({ '.github/workflows/x.yml': HDR + '    steps:\n      - uses: actions/checkout@v4\n' }), 'x.yml'));
  it('an unpinned action in flow style ({ uses: ...@v4 }) fails', () =>
    red(run({ '.github/workflows/x.yml': HDR + '    steps:\n      - { uses: actions/checkout@v4 }\n' })));
  it('pull_request_target that checks out the PR head fails', () =>
    red(run({ '.github/workflows/x.yml': 'name: x\non: pull_request_target\npermissions:\n  contents: read\njobs:\n  j:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0\n        with: { ref: "${{ github.event.pull_request.head.sha }}" }\n      - run: npm ci && npm test\n' })));
  it('job-level write in a workflow other than ci.yml fails', () =>
    red(run({ '.github/workflows/x.yml': HDR + '    permissions:\n      contents: write\n    steps:\n      - run: echo hi\n' })));
  it('job-level write in ci.yml written in flow style fails', () => {
    const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8')
      .replace('  build-audit-test:\n    runs-on: ubuntu-latest\n', '  build-audit-test:\n    runs-on: ubuntu-latest\n    permissions: { contents: write }\n');
    expect(ci).toContain('permissions: { contents: write }');
    red(run({ '.github/workflows/ci.yml': ci }));
  });
  it('a workflow that is not valid YAML fails', () =>
    red(run({ '.github/workflows/x.yml': HDR + '    steps:\n      - run: echo hi\n     - run: echo broken-indent\n  : : :\n' })));
  it('a job that deploys fails (no deploy may run from CI, CLAUDE.md §12.2)', () =>
    red(run({ '.github/workflows/x.yml': HDR + '    steps:\n      - run: npx vercel deploy --prod\n' })));
  // Corrector B: the first version matched `npm@11` ANYWHERE in the file, so a comment ("# TODO: npm@11") made it pass.
  // The check is now a function over the workflow with comments stripped, proven on seeds before it judges the real files.
  const installsWithNpm11 = (yml: string) => {
    const code = yml.split('\n').map((l) => l.replace(/(^|\s)#.*$/, '')).join('\n');
    if (!/\bnpm(@\S+)? ci\b/.test(code)) return true;
    // corrector A's note 3: an explicit old npm on an install line fails, whatever Node the job runs
    if ([...code.matchAll(/npm@(\d+)[^\s]*\s+ci\b/g)].some((m) => Number(m[1]) < 11)) return false;
    const ciLinesOk = [...code.matchAll(/^.*\bnpm(@\S+)? ci\b.*$/gm)].every((m) => /npx -y npm@1[1-9](\.\S*)? ci\b|npm@1[1-9](\.\S*)? ci\b/.test(m[0]));
    const nodes = [...code.matchAll(/node-version:\s*['"]?(\d+)/g)].map((m) => Number(m[1]));
    const allNodesShipNpm11 = nodes.length > 0 && nodes.every((n) => n >= 24);
    return ciLinesOk || allNodesShipNpm11;
  };
  it('CONTROL (lockfile check): plain `npm ci` on Node 22 is caught', () =>
    expect(installsWithNpm11('steps:\n  - uses: actions/setup-node@x\n    with: { node-version: 22 }\n  - run: npm ci\n')).toBe(false));
  it('CONTROL (lockfile check): `npm@11` only in a comment does not count', () =>
    expect(installsWithNpm11('# TODO npm@11\nsteps:\n  - with: { node-version: 22 }\n  - run: npm ci # npm@11 later\n')).toBe(false));
  it('CONTROL (lockfile check): one job on Node 24 does not cover another job still on Node 22', () =>
    expect(installsWithNpm11('a:\n  - with: { node-version: 24 }\nb:\n  - with: { node-version: 22 }\n  - run: npm ci\n')).toBe(false));
  it('CONTROL (lockfile check): an explicit `npm@10 ci` on Node 24 is caught', () =>
    expect(installsWithNpm11('steps:\n  - with: { node-version: 24 }\n  - run: npx -y npm@10 ci\n')).toBe(false));
  it('CONTROL (lockfile check): `npx -y npm@11 ci` on every install line passes; Node 24 everywhere passes', () => {
    expect(installsWithNpm11('steps:\n  - with: { node-version: 22 }\n  - run: npx -y npm@11 ci\n')).toBe(true);
    expect(installsWithNpm11('steps:\n  - with: { node-version: 24 }\n  - run: npm ci\n')).toBe(true);
  });
  it('CI installs with an npm that accepts the lockfile (npm 10 refuses it; ci.yml runs Node 22 = npm 10)', () => {
    // Static half of finding C1: a workflow that runs `npm ci` must pin an npm >= 11 (or a Node that ships one).
    for (const f of fs.readdirSync(path.join(root, '.github/workflows'))) {
      const t = fs.readFileSync(path.join(root, '.github/workflows', f), 'utf8');
      expect(installsWithNpm11(t), `${f} runs npm ci on Node 22's npm 10, which refuses package-lock.json (joi@18 missing)`).toBe(true);
    }
  });
});

describe('prelaunch-gates — seeded manifest/source disagreements', () => {
  const clean = JSON.parse(fs.readFileSync(path.join(root, 'config', 'prelaunch-gates.v0.json'), 'utf8'));
  const AUDIT = path.join(root, 'scripts', 'audit', 'prelaunch-gates.mjs');
  function run(manifest: unknown, ...extra: string[]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gates-attack-'));
    const f = path.join(dir, 'gates.json');
    fs.writeFileSync(f, JSON.stringify(manifest));
    const r = spawnSync(process.execPath, [AUDIT, '--file', f, ...extra], { encoding: 'utf8', cwd: root });
    fs.rmSync(dir, { recursive: true, force: true });
    return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  }
  const m = () => structuredClone(clean);
  it('CONTROL: the committed manifest passes, and --production is blocked', () => {
    green(run(m()));
    red(run(m(), '--production'), 'launch BLOCKED');
  });
  it('CONTROL: a quote its source does not contain fails', () => {
    const x = m(); x.gates[0].source.quote = 'a sentence no project document contains';
    red(run(x), 'quote not found');
  });
  it('a gate citing the manifest itself as its source fails (self-citation)', () => {
    const x = m(); x.gates[0].source = { file: 'config/prelaunch-gates.v0.json', quote: clean.gates[0].source.quote };
    red(run(x));
  });
  it("a gate citing the builder's own triage notes fails (not a source document)", () => {
    const x = m(); x.gates[0].source = { file: 'review/ci-triage.md', quote: clean.gates[0].source.quote };
    red(run(x));
  });
  it('a gate whose title says something its quote does not fails (title "crisis numbers re-dialled", quote about the Information Officer)', () => {
    const x = m(); x.gates[0].title = 'Crisis numbers re-dialled by a human';
    red(run(x));
  });
  it('--production fails when every gate is flipped to non-blocking (the sources call them mandatory)', () => {
    const x = m(); for (const g of x.gates) g.blockingForProduction = false;
    red(run(x, '--production'));
  });
  it('--production fails when 17 of the 18 gates are deleted and the last is signed', () => {
    const x = m(); x.gates = [x.gates[0]];
    x.gates[0].signedOff = true; x.gates[0].signoff = { by: 'Synthetic Signer', on: '2026-12-01', evidence: 'CLAUDE.md' };
    red(run(x, '--production'));
  });
  it('a signoff dated 2026-02-31 (no such day) fails', () => {
    const x = m(); x.gates[0].signedOff = true; x.gates[0].signoff = { by: 'Synthetic Signer', on: '2026-02-31', evidence: 'CLAUDE.md' };
    red(run(x));
  });
  it('signoff evidence outside the repository fails', () => {
    const x = m(); x.gates[0].signedOff = true; x.gates[0].signoff = { by: 'Synthetic Signer', on: '2026-12-01', evidence: '../../../../../../etc/hostname' };
    red(run(x));
  });
  it('signoff evidence that is the manifest itself fails', () => {
    const x = m(); x.gates[0].signedOff = true; x.gates[0].signoff = { by: 'Synthetic Signer', on: '2026-12-01', evidence: 'config/prelaunch-gates.v0.json' };
    red(run(x));
  });
});

describe('dead-code — a new unused file (Knip stubbed with the JSON shape the pinned Knip 6.56.2 emits)', () => {
  // Captured 19 Dec from `knip --reporter json` with one unused file seeded at src/lib/zz-seed.ts: Knip 6 lists unused
  // files inside issues[].files; the audit only counts a top-level report.files.
  const issue = (over: Record<string, unknown>) => ({ file: 'src/lib/zz-seed.ts', binaries: [], dependencies: [], devDependencies: [], duplicates: [], exports: [], files: [], types: [], unlisted: [], unresolved: [], ...over });
  const run = (report: unknown) => sandbox('dead-code', {
    'node_modules/knip/bin/knip.js': `process.stdout.write(${JSON.stringify(JSON.stringify(report))});\n`,
    'config/dead-code-baseline.json': JSON.stringify({ counts: { files: 0, dependencies: 0, devDependencies: 0, unlisted: 0, binaries: 0, unresolved: 0, exports: 0, types: 0, duplicates: 0 } })
  });
  // Corrector B: this block runs a STUB of Knip, so it proves the audit's arithmetic on a captured shape, not the shape
  // itself. If Knip is upgraded the shape can change under the stub and every test here keeps its old verdict. Pin it:
  // a new Knip turns this red until someone re-captures the JSON from the real tool (corrector B re-ran the real Knip on
  // the real tree, 19 Dec: one unused file sits in issues[].files and the audit prints "files 0" — F22 confirmed).
  it('the stub shape was captured from the Knip actually installed (6.56.2)', () => {
    const v = JSON.parse(fs.readFileSync(path.join(root, 'node_modules', 'knip', 'package.json'), 'utf8')).version;
    expect(v, 're-capture `knip --reporter json` with one seeded unused file, update issue() below, then this pin').toBe('6.56.2');
  });
  it('CONTROL: an empty report passes', () => green(run({ issues: [], suppressed: [] })));
  it('CONTROL: a new unused export fails', () => red(run({ issues: [issue({ exports: [{ name: 'zzUnused' }] })] }), 'new dead code'));
  it('a new unused file fails', () => red(run({ issues: [issue({ files: [{ name: 'src/lib/zz-seed.ts' }] })], suppressed: [] })));
});

describe('bundle-budget — the served copy of the crisis card', () => {
  const CLEAN = '<!doctype html><title>help</title><p>numbers</p>\n';
  const run = (files: Record<string, string>) => sandbox('bundle-budget', { 'src/lib/generated/crisis-card.html': CLEAN, 'static/help-card.html': CLEAN, '.svelte-kit/output/client/a.js': 'export{};\n', ...files });
  it('CONTROL: clean passes', () => green(run({})));
  it('CONTROL: a <script> in the generated card fails', () => red(run({ 'src/lib/generated/crisis-card.html': CLEAN.replace('</p>', '</p><script>1</script>') }), 'crisis card contains <script>'));
  it('a <script> in static/help-card.html (the copy served at /help-card.html) fails', () =>
    red(run({ 'static/help-card.html': CLEAN.replace('</p>', '</p><script>1</script>') })));
});
