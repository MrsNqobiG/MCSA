// L1007 — no words of his in a log line (CLAUDE.md §4): the check that reads the code, and the logger itself.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { caught, clean, sandbox } from './gate-sandbox';
import { log } from '../../src/lib/server/log';

const A = 'src/lib/server/a.ts', IMPORT = "import { log } from './log';\n";
const scan = (body: string, file = A) => sandbox('log-scan', { [file]: body });

describe('log-scan: planted faults', () => {
  it.each([
    ['a plain event', `${IMPORT}export const f = (id: string) => log.info('post_saved', { ticketId: id, count: 1 });`],
    ['an event without fields', `${IMPORT}export const f = () => log.warn('reply_failed');`],
    ['an error by its kind', `${IMPORT}export const f = (e: Error & { code?: string }) => log.error('db_dropped', { kind: e.name, code: e.code ?? 'unknown' });`],
    ['the word console in a comment and a string', "// the console\nexport const title = 'Security console';"],
    ['another log', "export const log = { info(s: string) { return s; } };\nexport const f = (body: string) => log.info(body);"]
  ])('passes %s', (_, body) => clean(scan(body)));

  it.each([
    ['his words joined to the log text', `${IMPORT}export const f = (post) => log.info('post saved: ' + post.body);`],
    ['his words in a template', `${IMPORT}export const f = (post) => log.info(\`saved \${post.body}\`);`],
    ['a variable as the log text', `${IMPORT}export const f = (x) => log.info(x);`],
    ['his words in the allowed field "reason"', `${IMPORT}export const f = (post) => log.info('post_saved', { reason: post.body });`],
    ['his words under a longer name', `${IMPORT}export const f = (replyText) => log.info('post_saved', { reason: replyText.slice(0, 40) });`],
    ['the message of an error', `${IMPORT}export const f = (e) => log.error('save_failed', { reason: e.message });`],
    ['fields from a variable', `${IMPORT}export const f = (fields) => log.info('post_saved', fields);`],
    ['fields spread in', `${IMPORT}export const f = (post) => log.info('post_saved', { count: 1, ...post });`],
    ['a field name from a variable', `${IMPORT}export const f = (k) => log.info('post_saved', { [k]: 1 });`],
    ['the logger under another name', "import { log as say } from './log';\nexport const f = (post) => say.info(post.body);"],
    ['the logger handed on', `${IMPORT}export const say = log.info;`],
    ['the logger by brackets', `${IMPORT}export const f = (post) => log['info'](post.body);`],
    ['the whole logger module', "import * as l from '$lib/server/log';\nexport const f = (post) => l.log.info(post.body);"],
    ['console.trace', 'export const f = (b) => console.trace(b);'],
    ['console by brackets', "export const f = (b) => console['log'](b);"],
    ['console under another name', 'const { log } = console;\nexport const f = (b) => log(b);'],
    ['process.stdout.write', 'export const f = (b) => process.stdout.write(b);']
  ])('catches %s', (_, body) => caught(scan(body), A));

  it('reads .mjs files, and the script and the markup of a page', () => {
    caught(scan('export const f = (b) => console.info(b);', 'src/lib/a.mjs'), 'src/lib/a.mjs');
    caught(scan('<script lang="ts">\n  let { b } = $props();\n  console.dir(b);\n</script>\n<p>{b}</p>', 'src/routes/+page.svelte'), '+page.svelte');
    caught(scan('<button onclick={() => console.table(b)}>x</button>', 'src/routes/+page.svelte'), '+page.svelte');
    clean(scan('<h1>Security console</h1>', 'src/routes/+page.svelte'));
  });
});

describe('the logger, if something gets past the check', () => {
  afterEach(() => vi.restoreAllMocks());
  const written = (msg: string, fields?: Record<string, unknown>) => {
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    log.info(msg, fields);
    return JSON.parse(out.mock.calls.at(-1)![0] as string) as Record<string, unknown>;
  };
  const WORDS = 'I feel alone tonight';

  it('writes events, ids, routes and counts as before', () => {
    const fields = { eventType: 'post.create', route: '/api/posts/[id]', status: 503, count: 0, ticketId: '00000000-0000-4000-8000-000000000000', kind: 'api_529' };
    expect(written('post_saved', fields)).toMatchObject({ level: 'info', msg: 'post_saved', ...fields });
  });
  it('never writes words: not in the text, a field, a field name or something nested', () => {
    expect(JSON.stringify(written(`saved: ${WORDS}`))).not.toContain('alone');
    for (const f of [{ reason: WORDS }, { reason: { a: WORDS } }, { reason: [WORDS] }, { [WORDS]: 1 }, { body: WORDS }]) {
      expect(JSON.stringify(written('post_saved', f)), JSON.stringify(f)).not.toContain('alone');
    }
  });
  it('says that something was left out', () => {
    expect(written(`saved: ${WORDS}`).msg).toBe('unnamed_event');
    expect(written('post_saved', { reason: WORDS }).reason).toBe('_left_out');
    expect(written('post_saved', { body: WORDS })._dropped_body).toBe(true);
  });
});
