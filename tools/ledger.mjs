/**
 * The build log, from both places (L870): BUILD_LEDGER.md, the old single file, kept as it is; and ledger/<number>.md, one file for
 * each new entry, so two branches never edit the same file. Every tool that reads the log reads it through here.
 */
import fs from 'node:fs';
import path from 'node:path';

const OLD = 'BUILD_LEDGER.md', DIR = 'ledger';
const NUMBER = '[A-Z]\\d+[a-z]?'; // L870, F261, G82: every session's own letter

/**
 * @param {string} root the repository
 * @returns {{ entries: { id: string, text: string, file: string }[], problems: string[] }}
 */
export function readLedger(root) {
  const split = (/** @type {string} */ text, /** @type {string} */ file, /** @type {string} */ number) => text.split(new RegExp(`^(?=## ${number}\\b)`, 'm')).flatMap((t) => { const id = t.match(new RegExp(`^## (${number})\\b`))?.[1]; return id ? [{ id, text: t, file }] : []; });
  const was = fs.readFileSync(path.join(root, OLD), 'utf8');
  const entries = split(was, OLD, 'L\\d+'); // as it always was: an L entry holds the F and G entries written under it
  const old = new Set([...was.matchAll(new RegExp(`^#{2,3} (${NUMBER})\\b`, 'gm'))].map((m) => m[1])), problems = [];
  const dir = path.join(root, DIR);
  for (const name of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    if (name === 'README.md') continue;
    const file = `${DIR}/${name}`, id = name.match(new RegExp(`^(${NUMBER})\\.md$`))?.[1];
    if (!id) { problems.push(`${file}: a file here is named by its number, like L870.md`); continue; }
    const text = fs.readFileSync(path.join(dir, name), 'utf8'), own = split(text, file, NUMBER);
    const headings = text.match(new RegExp(`^#{2,3} ${NUMBER}\\b`, 'gm')) ?? [];
    if (own.length !== 1 || headings.length !== 1 || own[0].id !== id || !text.startsWith('## ')) problems.push(`${file}: holds one entry, its own, and starts with "## ${id}"`);
    if (old.has(id)) problems.push(`${file}: ${id} is already in ${OLD}`);
    entries.push(...own);
  }
  return { entries, problems };
}
