/**
 * L1011: which modules a source file loads, in any form: import, export … from, import('…'), require('…'), and in a
 * page both its script and its markup. Read with TypeScript's own reader, so a comment is not an import.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

/** @param {string} file @param {string} text @returns {{ specs: string[], unread: string[] }} `unread`: loads whose name is worked out at run time */
export function modulesOf(file, text) {
  const code = file.endsWith('.svelte') ? svelteCode(text) : text;
  const src = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const specs = [], unread = [];
  const visit = (n) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) specs.push(n.moduleSpecifier.text);
    if (ts.isExternalModuleReference(n) && ts.isStringLiteralLike(n.expression)) specs.push(n.expression.text);
    if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || /^(require|createRequire\(.*\))$/.test(n.expression.getText()))) {
      const [a] = n.arguments;
      if (a && ts.isStringLiteralLike(a)) specs.push(a.text); else unread.push(n.getText().slice(0, 60));
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
  return { specs, unread };
}

/** the scripts as they are, then every import('…') or require('…') written in the markup */
function svelteCode(text) {
  const scripts = [];
  const markup = text.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (_, code) => { scripts.push(code); return ''; }).replace(/<!--[\s\S]*?-->/g, '');
  return [...scripts, ...[...markup.matchAll(/\b(?:import|require)\s*\([^()]*\)/g)].map((m) => m[0] + ';')].join('\n;');
}

/** what a specifier means inside this repository: a path from the root, or null for a package */
export function localPath(from, spec) {
  if (/^(\$lib|#lib)(\/|$)/.test(spec)) return 'src/lib' + spec.slice(4);
  if (!spec.startsWith('.') && !spec.startsWith('/')) return null;
  const parts = spec.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const p of spec.split('/')) if (p === '..') parts.pop(); else if (p && p !== '.') parts.push(p);
  return parts.join('/');
}

/** the file a path stands for, or null. A .js in an import can be a .ts on disk. */
export function fileAt(root, p) {
  const tries = ['', '.ts', '.js', '.mjs', '/index.ts', '/index.js'].map((x) => p + x).concat(p.replace(/\.js$/, '.ts'));
  return tries.find((t) => fs.statSync(path.join(root, t), { throwIfNoEntry: false })?.isFile()) ?? null;
}

/** every file the given files load, straight or through others: file → the one that loads it */
export function reachedFrom(root, files) {
  const via = new Map(files.map((f) => [f, null]));
  for (const f of via.keys()) { // a Map walks what is added on the way
    if (!/\.(svelte|[cm]?[jt]sx?)$/.test(f) || !fs.existsSync(path.join(root, f))) continue;
    for (const spec of modulesOf(f, fs.readFileSync(path.join(root, f), 'utf8')).specs) {
      const local = localPath(f, spec), hit = local && (fileAt(root, local) ?? local);
      if (hit && !via.has(hit)) via.set(hit, f);
    }
  }
  return via;
}
