#!/usr/bin/env node
/**
 * log-scan — no words of his in a log line (CLAUDE.md §4). It reads the code itself (TypeScript's own parser), not text:
 *  - only src/lib/server/log.ts may touch `console` or process.stdout/stderr;
 *  - the logger is called directly, as log.info|warn|error('an_event', { … }): the text is one plain snake_case string,
 *    never built from data, and the fields are written out there and then;
 *  - every field is one the logger keeps: it drops any other, and the reason would be missing when somebody needs it;
 *  - no field takes a value whose name says content (body, message, note …; the list is CONTENT below).
 * L1007. It cannot know what a harmless name holds: `reason: x` passes. log.ts is the second line: it writes only
 * numbers, booleans and short codes without spaces.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const LOGGER = 'src/lib/server/log.ts';
const KEPT = new Set((/ALLOWED_FIELDS = new Set\(\[([\s\S]*?)\]\)/.exec(fs.readFileSync(path.join(ROOT, LOGGER), 'utf8'))?.[1] ?? '').match(/\w+/g));
const CONTENT = new Set(['body', 'text', 'content', 'message', 'messages', 'note', 'notes', 'word', 'words', 'reply', 'comment', 'comments',
  'description', 'title', 'draft', 'answer', 'answers', 'mood', 'checkin', 'passphrase', 'password', 'secret', 'token', 'cookie', 'cookies', 'header', 'headers',
  'authorization', 'stack', 'email', 'phone', 'username']);
const words = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
const failures = [];

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(svelte|[cm]?[jt]sx?)$/.test(p)) yield p;
  }
}

/** a name used as a value; not `x.name`, not `{ name: … }` */
const isUse = (n) => !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n);

function read(rel, code, firstLine = 1) {
  const src = ts.createSourceFile(rel, code, ts.ScriptTarget.Latest, true, /x$/.test(rel) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const bad = (n, why) => failures.push(`${rel}:${src.getLineAndCharacterOfPosition(n.getStart()).line + firstLine}: ${why}`);
  const loggers = new Set();
  for (const s of src.statements) {
    if ((!ts.isImportDeclaration(s) && !ts.isExportDeclaration(s)) || !s.moduleSpecifier || !/(^|\/)log(\.[jt]s)?$/.test(s.moduleSpecifier.text)) continue;
    const named = ts.isImportDeclaration(s) && s.importClause?.namedBindings;
    if (!named || !ts.isNamedImports(named)) { bad(s, "import the logger by name: import { log } from '…/log'"); continue; }
    for (const e of named.elements) if ((e.propertyName ?? e.name).text === 'log') loggers.add(e.name.text);
  }
  const call = (n) => {
    const [event, fields, ...more] = n.arguments;
    if (!event || !ts.isStringLiteral(event) || !/^[a-z0-9_]{1,64}$/.test(event.text)) bad(n, 'the log text must be one plain snake_case event name, never built from data');
    if (more.length) bad(n, 'a log call takes an event and its fields, nothing more');
    if (!fields) return;
    if (!ts.isObjectLiteralExpression(fields)) return bad(n, 'write the log fields out here, so they can be read');
    for (const p of fields.properties) {
      if (!(ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) || !ts.isIdentifier(p.name)) { bad(p, 'write each log field out as name: value'); continue; }
      if (!KEPT.has(p.name.text)) bad(p, `the logger drops the field "${p.name.text}": use one of ${[...KEPT].join(', ')}`);
      const look = (v) => {
        if ((ts.isIdentifier(v) || ts.isStringLiteral(v)) && !(ts.isStringLiteral(v) && !ts.isElementAccessExpression(v.parent))) {
          const hit = words(v.text).find((w) => CONTENT.has(w));
          if (hit) bad(p, `the log field "${p.name.text}" takes "${v.text}": that name says content`);
        }
        ts.forEachChild(v, look);
      };
      look(ts.isPropertyAssignment(p) ? p.initializer : p.name);
    }
  };
  const visit = (n) => {
    if (ts.isIdentifier(n) && n.text === 'console' && (isUse(n) || ts.isPropertyAccessExpression(n.parent))) bad(n, `raw console: use ${LOGGER}`);
    if (ts.isPropertyAccessExpression(n) && /^std(out|err)$/.test(n.name.text)) bad(n, `raw ${n.name.text}: use ${LOGGER}`);
    if (ts.isIdentifier(n) && loggers.has(n.text) && isUse(n) && !ts.isImportSpecifier(n.parent)) {
      const m = n.parent, c = m.parent;
      if (ts.isPropertyAccessExpression(m) && m.expression === n && /^(info|warn|error)$/.test(m.name.text) && ts.isCallExpression(c) && c.expression === m) call(c);
      else bad(n, 'call the logger directly: log.info(…), log.warn(…) or log.error(…)');
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}

let files = 0;
for (const f of walk(path.join(ROOT, 'src'))) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (rel === LOGGER) continue;
  files++;
  const text = fs.readFileSync(f, 'utf8');
  if (!rel.endsWith('.svelte')) { read(rel, text); continue; }
  const line = (i) => text.slice(0, i).split('\n').length;
  const markup = text.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (whole, code, at) => { read(rel, code, line(at + whole.indexOf('>') + 1)); return whole.replace(/[^\n]/g, ' '); });
  for (const m of markup.matchAll(/\bconsole(\?\.|\.|\[)['"\w]/g)) failures.push(`${rel}:${line(m.index)}: raw console in the page: use ${LOGGER} on the server`);
}
if (failures.length) {
  console.error('log-scan FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`log-scan OK (${files} files)`);
