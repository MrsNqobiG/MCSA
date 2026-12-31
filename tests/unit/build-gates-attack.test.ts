// L1014 — planted faults in the checks of the build itself: workflows, unused files, the help card, and the screens.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { caught, clean, sandbox } from './gate-sandbox';

const root = path.resolve(__dirname, '..', '..'), read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');

describe('ci-pins', () => {
  const COPY = ['.github/workflows', 'playwright.config.ts', 'Dockerfile', 'lighthouserc.cjs'];
  const scan = (files: Record<string, string> = {}) => sandbox('ci-pins', files, { copy: COPY });
  const X = '.github/workflows/extra.yml', pin = 'a'.repeat(40);
  const job = (steps: string, more = '', top = 'permissions:\n  contents: read\n') => ({ [X]: `name: extra\non:\n  workflow_dispatch:\n${top}jobs:\n  one:\n    runs-on: ubuntu-latest\n${more}    steps:\n${steps}\n` });
  it('passes the workflows as they are, and one more plain one', () => { clean(scan()); clean(scan(job(`      - uses: actions/checkout@${pin}\n      - run: echo ok`))); });
  it.each<[string, Record<string, string>]>([
    ['an unpinned action on one line', job('      - { uses: actions/checkout@v7 }')],
    ['an unpinned action under a quoted name', job('      - "uses": actions/checkout@v7')],
    ['an image without its checksum', job('      - uses: docker://alpine:3')],
    ['a job from elsewhere, unpinned', { [X]: 'name: x\non: workflow_dispatch\npermissions: { contents: read }\njobs:\n  one:\n    uses: some/repo/.github/workflows/a.yml@main\n' }],
    ['write permission on one line', job('      - run: echo ok', '', 'permissions: { contents: write }\n')],
    ['write permission in a job of another workflow', job('      - run: echo ok', '    permissions:\n      contents: write\n')],
    ['write permission in quotes', job('      - run: echo ok', "    permissions: { packages: 'write' }\n")],
    ['every permission', job('      - run: echo ok', '    permissions: write-all\n')],
    ['a trigger that hands a stranger our rights', { [X]: job('      - run: echo ok')[X].replace('workflow_dispatch', 'pull_request_target') }],
    ['a job that deploys', job('      - run: npx vercel deploy --prod')],
    ['a job that deploys through an action', job(`      - uses: some/pages-deploy@${pin}`)],
    ['a job that names a place to deploy to', job('      - run: echo ok', '    environment: production\n')],
    ['a file GitHub cannot read', { [X]: 'name: x\non: [push\njobs:\n  one: {\n' }],
    ['the same key twice, where the last one wins', { [X]: job('      - run: echo ok')[X] + 'permissions:\n  contents: read\n' }]
  ])('catches %s', (_, files) => caught(scan(files), 'extra.yml'));
});

describe('dead-code', () => {
  const scan = (files: Record<string, string>) => sandbox('dead-code', {
    'package.json': '{ "name": "x", "type": "module" }', 'knip.json': '{ "entry": ["src/main.js"], "project": ["src/**/*.js"] }',
    'config/dead-code-baseline.json': '{ "counts": {} }', 'src/main.js': "import { a } from './a.js';\nconsole.log(a);\n", 'src/a.js': 'export const a = 1;\n', ...files
  });
  it('passes when every file is used', () => clean(scan({})));
  it('catches a file nobody uses', () => caught(scan({ 'src/left.js': 'export const b = 1;\n' }), 'src/left.js'));
});

describe('bundle-budget: the help card', () => {
  const CARD = 'src/lib/generated/crisis-card.html', SERVED = 'static/help-card.html';
  const scan = (more: string) => sandbox('bundle-budget', { [CARD]: read(CARD), [SERVED]: read(SERVED).replace('</body>', `${more}</body>`) });
  it('has nothing to say about the card as it is', () => expect(scan('').out).not.toContain('FAIL'));
  it.each([['a script', '<script>x()</script>'], ['a handler', '<p onclick="x()">a</p>'], ['a handler without quotes', '<img src=x onerror=x()>'], ['a script in a link', '<a href="javascript:x()">a</a>'], ['a picture from elsewhere', '<img src="https://example.com/a.png">']])(
    'catches %s in the card he is served', (_, more) => caught(scan(more), 'help-card.html'));
});

describe('screen-parity', () => {
  const INDEX = 'docs/extracted/screen-index.json', index = JSON.parse(read(INDEX)) as { screens: { code: string; stateId: string | null }[] };
  const visits = index.screens.map((s) => (!s.stateId ? "'dm=locked'" : /^(checkin|sticker)$/.test(s.stateId) ? `'overlay=${s.stateId}'` : `'${s.stateId}'`));
  const scan = (list: unknown, spec: string) => sandbox('screen-parity', { 'BUILD_LEDGER.md': '# Log\n', 'src/lib/mockup/logic.js': read('src/lib/mockup/logic.js'), [INDEX]: JSON.stringify(list), 'tests/e2e/a.spec.ts': spec }, { copy: ['tools/ledger.mjs'] });
  const all = `export const a = [${visits.join(', ')}];`;
  it('passes when every screen is visited', () => clean(scan(index, all)));
  it('catches a screen that is only named in a comment', () => {
    const last = index.screens.findLastIndex((s) => s.stateId);
    const rest = visits.filter((_, i) => i !== last).join(', ');
    caught(scan(index, `export const a = [${rest}];\n// ${visits[last]}`), index.screens[last].code);
    caught(scan(index, `export const a = [${rest}]; /* ${visits[last]} */`), index.screens[last].code);
  });
  it('catches a list that has shrunk', () => { caught(scan({ screens: [] }, all), '40'); caught(scan({ screens: index.screens.slice(1) }, all), '40'); });
});
