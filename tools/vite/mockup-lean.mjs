import fs from 'node:fs';
import path from 'node:path';

/**
 * L1126: the design file's own logic (src/lib/mockup/logic.js) is generated word for word, and works out some things only the
 * design tool showed: its side panel, its role switch, the frame round the phone. No screen of ours reads them, yet every first
 * visit downloaded them. The browser's copy leaves these out. The server and the tests keep the whole file.
 * A name that a screen does read stops the build; so does one that is no longer in the file.
 */
export const NOT_SHOWN = ['showPanels', 'wrapPad', 'wrapMinH', 'wallRows', 'emojis', 'shareBg', 'shareFg', 'onCallFg', 'goPopiaMember', 'reqBg', 'reqTrack', 'reqKnob', 'roles', 'index', 'modFilters', 'goPro', 'goHealth', 'goConsent'];
const FILE = path.join('src', 'lib', 'mockup', 'logic.js');

/** Every place in our own code that reads one of these from the design's values. In a page of its own, `data` is what its server sent. @param {string} root @param {string[]} names */
export function readBy(root, names) {
  const reads = new RegExp(`\\b\\w+\\??\\.(${names.join('|')})(?![\\w$])(?!\\s*=[^=])`, 'g');
  return fs.globSync('src/**/*.{js,ts,svelte}', { cwd: root }).filter((f) => path.normalize(f) !== FILE)
    .flatMap((f) => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(reads)].filter((m) => !(m[0].startsWith('data.') && f.includes('routes'))).map((m) => `${f}: ${m[0]}`));
}

/** @param {string} code @param {(code: string) => any} parse @param {string[]} [names] */
export function lean(code, parse, names = NOT_SHOWN) {
  const cls = parse(code).body.find((/** @type {any} */ n) => n.type === 'ClassDeclaration');
  const steps = cls.body.body.find((/** @type {any} */ b) => b.key?.name === 'renderVals').value.body.body;
  const props = steps.at(-1).argument.properties;
  /** @type {[number, number][]} */
  const cut = [];
  for (const name of names) {
    const p = props.find((/** @type {any} */ x) => x.key?.name === name);
    if (!p) throw new Error(`mockup-lean: "${name}" is not in ${FILE}`);
    cut.push([p.start, code[p.end] === ',' ? p.end + 1 : p.end]);
  }
  // then what was worked out only for those: a const nothing else in the function mentions
  const without = () => cut.reduce((s, [a, b]) => s.slice(0, a) + ' '.repeat(b - a) + s.slice(b), code);
  for (let more = true; more;) {
    more = false;
    const left = without();
    for (const s of steps) {
      if (s.type !== 'VariableDeclaration' || s.declarations.length !== 1 || s.declarations[0].id.type !== 'Identifier' || !left.slice(s.start, s.end).trim()) continue;
      const rest = left.slice(0, s.start) + left.slice(s.end);
      if (new RegExp(`(?<![\\w$])${s.declarations[0].id.name}(?![\\w$])`).test(rest)) continue;
      cut.push([s.start, s.end]); more = true;
    }
  }
  return without();
}

/** @returns {import('vite').Plugin} */
export function mockupLean() {
  let root = process.cwd();
  return {
    name: 'mcsa:mockup-lean',
    apply: 'build',
    configResolved(config) { root = config.root; },
    transform: {
      order: 'pre',
      handler(code, id) {
        if (this.environment?.name !== 'client' || !path.normalize(id.split('?')[0]).endsWith(path.join(path.sep, FILE))) return;
        const used = readBy(root, NOT_SHOWN);
        if (used.length) throw new Error(`mockup-lean: a screen reads what the browser's copy leaves out: ${used.join('; ')}`);
        return { code: lean(code, (c) => this.parse(c)), map: null };
      }
    }
  };
}
