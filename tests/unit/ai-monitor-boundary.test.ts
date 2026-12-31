// L1011 — planted AI on the crisis path, and a planted way for the monitor to reach a man's words.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { caught, clean, sandbox } from './gate-sandbox';

const real = (f: string) => fs.readFileSync(path.resolve(__dirname, '..', '..', f), 'utf8');
const AI = ['src/lib/server/ai'], LOGIC = 'src/lib/server/triage.ts', CARE = 'src/lib/server/care.ts';

describe('ai-boundary: planted faults', () => {
  const scan = (files: Record<string, string>) => sandbox('ai-boundary', files, { copy: AI });
  it('passes the app as it is written today', () => clean(scan({
    [LOGIC]: "import { z } from 'zod';\nimport { getPool } from './db';\nexport const wa = 'https://wa.me/';\n// see https://docs.example.com\n",
    'src/routes/moderate/+page.server.ts': "import { assist } from '$lib/server/ai/moderation-assist';\nexport const load = assist;\n",
    'src/lib/server/env.ts': 'export const key = process.env.ANTHROPIC_API_KEY;\n'
  })));

  it.each<[string, string, string?]>([
    ['the AI client, imported', "import Anthropic from '@anthropic-ai/sdk';\nexport const a = Anthropic;"],
    ['a dynamic import', "export const ask = async () => (await import('@anthropic-ai/sdk')).default;"],
    ['require', "export const a = require('openai');"],
    ['a client no list knows', "import { ask } from 'some-new-model';\nexport const a = ask;"],
    ['a client that is only passed on', "export { default } from '@google/genai';"],
    ['an import whose name is worked out later', 'export const load = (name) => import(name);'],
    ['a model on the server itself', "import { spawn } from 'node:child_process';\nexport const a = () => spawn('ollama');"],
    ['a .mjs file', "import OpenAI from 'openai';\nexport const a = OpenAI;", 'src/lib/server/screen.mjs'],
    ['a page', "<script>\n  const ask = () => import('openai');\n</script>\n<p>x</p>", 'src/routes/help/+page.svelte'],
    ['the markup of a page', "{#await import('openai') then m}{m}{/await}", 'src/routes/help/+page.svelte'],
    ['a plain web call', "export const ask = (body) => fetch('https://api.anthropic.com/v1/x', { method: 'POST', body });"],
    ['a web call to a host no list knows', "export const ask = (body) => fetch('https://models.example.com/ask', { method: 'POST', body });"],
    ['a host without its https', "export const ask = (body) => fetch('https:' + '//' + 'api.openai.com/' + 'v1', { body });"],
    ['the key of the AI', 'export const k = env.ANTHROPIC_API_KEY;'],
    ['the AI folder, loaded later', "export const ask = async () => (await import('./ai/provider')).provider;"],
    ['the AI folder through its new path', "import { provider } from '#lib/server/ai/provider';\nexport const p = provider;"]
  ])('catches %s', (_, text, file = LOGIC) => caught(scan({ [file]: text }), file));

  it('catches the AI folder reached through the one page that may use it', () =>
    caught(scan({ 'src/routes/moderate/+page.server.ts': "export { assist } from '$lib/server/ai/moderation-assist';\n", [LOGIC]: "export { assist } from '../../routes/moderate/+page.server';\n" }), LOGIC));
  it('catches the AI folder reaching his words, straight, later or through a helper', () => {
    const plant = (line: string, more: Record<string, string> = {}) => scan({ 'src/lib/server/ai/extra.ts': line, [CARE]: 'export const words = 1;\n', [LOGIC]: 'export const words = 1;\n', ...more });
    caught(plant("import { words } from '../triage';\nexport const w = words;"), 'ai/extra.ts');
    caught(plant("export const w = () => import('../triage.js');"), 'ai/extra.ts');
    caught(plant("export { words } from '../helper';", { 'src/lib/server/helper.ts': "export { words } from './triage';\n" }), 'src/lib/server/helper.ts');
    caught(plant('export { words } from "../care";'), 'ai/extra.ts');
  });
});

describe('monitor-boundary: planted faults', () => {
  const FILES = ['monitor.ts', 'monitor-core.js', 'metrics.ts'].map((f) => `src/lib/server/${f}`), M = FILES[0];
  const scan = (more: string, files: Record<string, string> = {}) => sandbox('monitor-boundary', { ...Object.fromEntries(FILES.map((f) => [f, real(f)])), [M]: `${real(M)}\n${more}\n`, ...files });
  it('passes the monitor as it is', () => clean(scan('')));
  it.each<[string, string, Record<string, string>?]>([
    ['a helper that decrypts', "export { look } from './helper';", { 'src/lib/server/helper.ts': "import { decryptField } from './crypto';\nexport const look = (x) => decryptField(x);\n" }],
    ['a helper of a helper', "export { look } from './one';", { 'src/lib/server/one.ts': "export { look } from './two.js';\n", 'src/lib/server/two.js': "export { posts as look } from './posts';\n" }],
    ['a decrypting call in a helper that got its key elsewhere', "export { look } from './helper';", { 'src/lib/server/helper.ts': 'export const look = (x, d) => d.decryptField(x);\n' }],
    ['a dynamic import of his posts', 'export const look = () => import(`./posts`);'],
    ['his posts, read in double quotes', 'export const look = (q) => q("SELECT body FROM operational.posts");'],
    ['a write in double quotes', `export const look = (q) => q("UPDATE clinical.crisis_tickets SET status = 'closed'");`],
    ['another login, by a template', 'export const pool = getPool(`clinical`);']
  ])('catches %s', (_, more, files = {}) => {
    const r = scan(more, files);
    caught(r, 'src/lib/server/');
    expect(r.out).toMatch(/monitor/);
  });
});
