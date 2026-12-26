/**
 * The build log, from both places (L870): BUILD_LEDGER.md, the old single file, kept as it is; and ledger/<number>.md, one file for
 * each new entry, so two branches never edit the same file. Every tool that reads the log reads it through here.
 */
import fs from 'node:fs';
import path from 'node:path';

const OLD = 'BUILD_LEDGER.md', DIR = 'ledger';
const ENTRY = /^(?=## L\d+)/m, ID = /^## (L\d+)/;

/**
 * @param {string} root the repository
 * @returns {{ entries: { id: string, text: string, file: string }[], problems: string[] }}
 */
export function readLedger(root) {
  const split = (/** @type {string} */ text, /** @type {string} */ file) => text.split(ENTRY).filter((t) => ID.test(t)).map((t) => ({ id: /** @type {RegExpMatchArray} */ (t.match(ID))[1], text: t, file }));
  const entries = split(fs.readFileSync(path.join(root, OLD), 'utf8'), OLD);
  const old = new Set(entries.map((e) => e.id)), problems = [];
  const dir = path.join(root, DIR);
  for (const name of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    if (name === 'README.md') continue;
    const file = `${DIR}/${name}`, id = name.match(/^(L\d+)\.md$/)?.[1];
    if (!id) { problems.push(`${file}: a file here is named by its number, like L870.md`); continue; }
    const text = fs.readFileSync(path.join(dir, name), 'utf8'), own = split(text, file);
    if (own.length !== 1 || own[0].id !== id || !text.startsWith('## ')) problems.push(`${file}: holds one entry, its own, and starts with "## ${id}"`);
    if (old.has(id)) problems.push(`${file}: ${id} is already in ${OLD}`);
    entries.push(...own);
  }
  return { entries, problems };
}
