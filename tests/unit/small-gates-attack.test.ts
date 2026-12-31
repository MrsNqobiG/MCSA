// L1015 — planted faults in the six smaller checks.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { caught, clean, sandbox } from './gate-sandbox';
import { anyCount, hiddenAny, readsUnchecked } from '../../scripts/audit/lib/type-counts.mjs';

const root = path.resolve(__dirname, '..', '..'), read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');

describe('prefs-local: how a man reads stays on his phone', () => {
  const scan = (text: string, file: string) => sandbox('prefs-local', { [file]: text });
  it('passes server code without one', () => clean(scan('export const a = 1;', 'src/routes/me/+page.server.ts')));
  it.each([
    ['a page on the server', 'export const load = () => ({ highContrast: true });', 'src/routes/me/+page.server.ts'],
    ['a layout on the server', 'export const load = () => ({ textSize: 2 });', 'src/routes/+layout.server.ts'],
    ['an address outside /api', 'export const GET = () => reducedMotion;', 'src/routes/x/+server.ts'],
    ['another way of writing it', 'ALTER TABLE operational.accounts ADD COLUMN reduced_motion boolean;', 'db/migrations/0999_x.sql'],
    ['a name with dashes', "export const k = 'high-contrast';", 'src/lib/server/a.ts']
  ])('catches %s', (_, text, file) => caught(scan(text, file), file));
});

describe('handover-drift: every documented command', () => {
  const block = (lines: string) => sandbox('handover-drift', { 'docs/HANDOVER.md': '`'.repeat(3) + 'bash\n' + lines + '\n' + '`'.repeat(3) + '\n', 'package.json': '{ "scripts": { "build": "x" } }', 'tools/a.mjs': '' });
  it('passes commands that are there', () => clean(block('npm run build\nnode tools/a.mjs && npm ci   # a note')));
  it.each([['the second line', 'npm run build\nnpm run gone'], ['the second half of a line', 'npm run build && node tools/gone.mjs'], ['a line that goes on', 'npm run build && \\\n  npm run gone']])('catches one that is gone in %s', (_, lines) => caught(block(lines), 'gone'));
});

describe('stpa-trace: a danger on the way to help has a check that runs', () => {
  const DOC = 'docs/safety/stpa-crisis-path.md';
  const table = (last: string) => sandbox('stpa-trace', { [DOC]: Array.from({ length: 10 }, (_, i) => `| UCA-${i + 1} | x | ${i ? 'GUARD: `tests/a.test.ts`' : last} |`).join('\n'), 'tests/a.test.ts': '', 'docs/b.md': '' });
  it('passes a test', () => clean(table('GUARD: `tests/a.test.ts`, `docs/b.md`')));
  it.each([['the table itself', `GUARD: \`${DOC}\``], ['a text only', 'GUARD: `docs/b.md`']])('catches %s as a guard', (_, last) => caught(table(last), 'UCA-1'));
});

describe('plan-tracker: the list of work', () => {
  const plan = JSON.parse(read('config/plan-tracker.v0.json')) as { rows: { id: string; status: string; evidence?: string[] }[] };
  const scan = (change: (rows: typeof plan.rows) => typeof plan.rows, copy: string[] = []) => sandbox('plan-tracker', { 'config/plan-tracker.v0.json': JSON.stringify({ rows: change(structuredClone(plan.rows).map((r) => ({ ...r, evidence: r.evidence && ['a.md'] }))) }), 'a.md': '' }, { copy });
  it('passes the list with its evidence there', () => clean(scan((r) => r)));
  it('catches one row copied to hide the ones that went', () => caught(scan((rows) => rows.map((r) => (/^[SEG]-\d{3}$/.test(r.id) ? { ...r, id: 'S-001' } : r))), 'S-001'));
  it.each([['a folder', 'docs'], ['nothing', ''], ['a file elsewhere', '../../../etc/hostname']])('catches %s as evidence', (_, evidence) =>
    caught(scan((rows) => [...rows, { id: 'made-up', status: 'done', evidence: [evidence] }], ['docs/audit']), 'made-up'));
});

describe('security-boundary: the stores it may read', () => {
  const D = 'src/lib/server/security';
  const scan = (text: string, more: Record<string, string> = {}) => sandbox('security-boundary', { [`${D}/iforest.js`]: 'export const m = 1;\n', [`${D}/a.ts`]: text, ...more });
  it('passes the two it may', () => clean(scan("const a = getPool('audit'), b = getPool(`operational`);")));
  it.each([
    ['another store in other quotes', 'const a = getPool(`clinical`);'], ['a store named later', 'const a = getPool(store);'],
    ['his posts, loaded later', "const a = () => import('../posts');"], ['his posts by the long path', "import { p } from '#lib/server/posts';\nexport const a = p;"]
  ])('catches %s', (_, text) => caught(scan(text), 'security/a.ts'));
  it('catches a page that reaches the folder by its other name', () => caught(scan('', { 'src/routes/x/+page.server.ts': "import { m } from '#lib/server/security/iforest';\nexport const a = m;" }), 'src/routes/x/+page.server.ts'));
  it('catches acting code that reaches the learned model through a .mjs file', () =>
    caught(scan('', { 'src/lib/server/decrypt-guard.ts': "export { m } from './mid.mjs';", 'src/lib/server/mid.mjs': "export { m } from './security/iforest.js';" }), 'learned model'));
});

describe('type-ratchet: what it counts', () => {
  it('finds any inside another type, and not in a comment or a word', () => {
    expect(hiddenAny('type A = Record<string, any>; type B = Map<any, 1>; type C = 1 | any; type D = any & A;')).toBe(4);
    expect(hiddenAny('// Record<string, any>\nconst a = "x, any"; /* | any */ const b = many | anyone;')).toBe(0);
    expect(anyCount('let a: any; b as any; f<any>(); let c: any[];')).toBe(4); // as it always counted
  });
  it('does not take JSON.parse for a check of what came in', () => {
    const route = (body: string) => readsUnchecked('src/routes/x/+server.ts', `export const POST = async ({ request }) => { ${body} };`);
    expect(route('const b = JSON.parse(await request.text());')).toBe(true);
    expect(route('const b = shape.parse(await request.json());')).toBe(false);
    expect(route('const b = shape.safeParse(JSON.parse(await request.text()));')).toBe(false);
  });
});
