// L1008 — planted secrets and planted raw HTML. Every value is made up, and is put together here so that this file
// does not set off the check it tests.
import { describe, expect, it } from 'vitest';
import { caught, clean, sandbox } from './gate-sandbox';

const FAKE = 'Zq8vR2mN7' + 'pL4xK9tWw';
const keyBlock = (kind = '') => `-----BEGIN ${kind}PRIVATE ` + `KEY-----\nbm90IGEga2V5\n-----END ${kind}PRIVATE ` + 'KEY-----\n';
const JWT = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxIn0', 'c2lnbmF0dXJlLXN5bnRoZXRpYw'].join('.');

describe('secret-scan: planted secrets', () => {
  const scan = (files: Record<string, string>) => sandbox('secret-scan', { 'src/ok.ts': 'export const ok = 1;\n', ...files }, { git: true });
  it('passes clean code, the template of .env, placeholders and values read from elsewhere', () => clean(scan({
    '.env.example': 'SESSION_SECRET=change-me-to-32-characters\n',
    'src/a.ts': "const a = { password: 'change-me-please-123', token: `${x}`, secret: process.env.SECRET };\n",
    '.github/workflows/x.yml': 'env:\n  API_KEY: ${{ secrets.API_KEY }}\n',
    'docs/a.md': 'The password is never kept. Set SESSION_SECRET in the environment.\n'
  })));

  it.each<[string, string, string]>([
    ['a password in src/', 'src/a.ts', `const b = { password: '${FAKE}' };\n`],
    ['a secret after an allowed one', 'src/a.ts', `const a = { password: 'change-me-please-123' };\nconst b = { password: '${FAKE}' };\n`],
    ['a secret on a line with an allowed one', 'src/a.ts', `const a = { password: 'change-me-please-123', secret: '${FAKE}' };\n`],
    ['a passphrase', 'src/a.ts', `const a = { passphrase: '${FAKE}' };\n`],
    ['a private key', 'config/k.pem', keyBlock()],
    ['an EC private key', 'docs/k.md', keyBlock('EC ')],
    ['an encrypted private key', 'k.txt', keyBlock('ENCRYPTED ')],
    ['a secret in tests/', 'tests/a.ts', `const api_key = '${FAKE}';\n`],
    ['a quoted secret in a workflow', '.github/workflows/x.yml', `env:\n  API_KEY: '${FAKE}'\n`],
    ['a bare secret in a workflow', '.github/workflows/x.yml', `env:\n  STRIPE_API_KEY: ${FAKE}\n`],
    ['a secret in the Dockerfile', 'Dockerfile', `ENV SESSION_SECRET=${FAKE}\n`],
    ['a tracked .env.production', '.env.production', 'A=1\n'],
    ['a tracked .env.local in a folder', 'config/.env.local', 'A=1\n'],
    ['a signed token under a plain name', 'src/a.ts', `const x = '${JWT}';\n`],
    ['a GitHub token under a plain name', 'src/a.ts', `const x = 'ghp_${'Z'.repeat(36)}';\n`],
    ['a database password for another host', 'tools/a.mjs', `const u = 'postgresql://app:${FAKE}@db.example.com/x';\n`]
  ])('catches %s, and does not print it', (_, file, text) => {
    const r = scan({ [file]: text });
    caught(r, file);
    expect(r.out, 'CI logs are public').not.toContain(FAKE);
    expect(r.out).not.toContain(JWT);
  });
});

describe('secret-scan: the made-up values of the tests', () => {
  const scan = (files: Record<string, string>) => sandbox('secret-scan', files, { git: true });
  const made = 'ci-owner' + '-pass';
  it('pass in CI, and nowhere near the app', () => {
    clean(scan({ '.github/workflows/x.yml': `env:\n  POSTGRES_PASSWORD: ${made}\n` }));
    caught(scan({ 'src/a.ts': `const a = { password: '${made}' };\n` }), 'src/a.ts');
    caught(scan({ '.github/workflows/x.yml': `env:\n  POSTGRES_PASSWORD: ${made}-${FAKE}\n` }), 'x.yml');
  });
});

describe('no-raw-html: planted raw HTML', () => {
  const scan = (text: string, file = 'src/lib/a.ts') => sandbox('no-raw-html', { [file]: text });
  it('passes text, and reading what is there', () => {
    clean(scan('<p>{x}</p>\n', 'src/lib/A.svelte'));
    clean(scan("export const f = (el) => el.outerHTML === '' || el.innerHTML == null;\n"));
  });
  it.each<[string, string, string?]>([
    ['{@html}', '<p>{@html x}</p>\n', 'src/lib/A.svelte'],
    ['innerHTML =', 'el.innerHTML = x;'],
    ['innerHTML +=', 'el.innerHTML += x;'],
    ['innerHTML ??=', 'el.innerHTML ??= x;'],
    ['outerHTML =', 'el.outerHTML = x;'],
    ['innerHTML by brackets', "el['innerHTML'] = x;"],
    ['srcdoc on a frame', '<iframe title="t" srcdoc={x}></iframe>\n', 'src/lib/A.svelte'],
    ['srcdoc in code', 'frame.srcdoc = x;'],
    ['bind:innerHTML', '<div contenteditable bind:innerHTML={x}></div>\n', 'src/lib/A.svelte'],
    ['createContextualFragment', 'range.createContextualFragment(x);'],
    ['setHTMLUnsafe', 'el.setHTMLUnsafe(x);'],
    ['document.writeln', 'document.writeln(x);'],
    ['a .mjs file', 'el.innerHTML = x;', 'src/lib/a.mjs'],
    ['the page around the app', '<script>document.body.innerHTML = location.hash</script>', 'src/app.html']
  ])('catches %s', (_, text, file = 'src/lib/a.ts') => caught(scan(text, file), file));
});
