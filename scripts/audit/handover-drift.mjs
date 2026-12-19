#!/usr/bin/env node
/**
 * handover-drift — HO1 (resilience addendum v1.1): documentation that cannot drift. Every command in
 * a ```bash block of docs/HANDOVER.md must resolve: an `npm run <script>` that exists, `npm ci`,
 * a `node <file>` / `npx <devDependency>` that exists, a `git`/`cp` line, or a line marked `# operator`.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const doc = fs.readFileSync(path.join(ROOT, 'docs', 'HANDOVER.md'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const devDeps = new Set(Object.keys(pkg.devDependencies ?? {}).map((d) => d.split('/').pop()));
const blocks = [...doc.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1].trim());
const fails = [];
let checked = 0;
// CI-R2 (corrector A, 19 Dec 2026): EVERY line of a block is a command (a block of two lines was judged by its first
// word only), `\` continuations are joined, and `cmd1 && cmd2` / `cmd1; cmd2` are each checked.
// A block marked "# operator" anywhere is still skipped whole (operator-side), as before.
const lines = [];
for (const block of blocks) {
  if (/#\s*operator/.test(block)) continue;
  for (const raw of block.replace(/\\\n\s*/g, ' ').split('\n')) {
    const line = raw.replace(/\s+#.*$/, '').trim();
    if (!line || line.startsWith('#')) continue;
    for (const part of line.split(/\s*(?:&&|\|\||;)\s*/)) if (part.trim()) lines.push(part.trim());
  }
}
for (const cmd of lines) {
  checked++;
  const words = cmd.split(/\s+/);
  const [bin, sub, arg] = words;
  if (bin === 'npm' && sub === 'ci') continue;
  if (bin === 'npm' && sub === 'run') { if (!pkg.scripts?.[arg]) fails.push(`npm script "${arg}" does not exist: ${cmd}`); continue; }
  if (bin === 'node') {
    const file = words.find((w) => /\.(mjs|js)$/.test(w));
    // build/ is the output of `npm run build` (documented just above it); it exists after a build, not in a fresh clone
    if (file && file.startsWith('build/')) { if (!pkg.scripts?.build) fails.push(`build output referenced but no build script: ${cmd}`); continue; }
    if (!file || !fs.existsSync(path.join(ROOT, file))) fails.push(`file missing: ${cmd}`);
    continue;
  }
  if (bin === 'npx') { if (!devDeps.has(sub)) fails.push(`npx tool "${sub}" is not a devDependency: ${cmd}`); continue; }
  if (bin === 'git' || bin === 'cp') continue;
  fails.push(`unrecognised command (add it to the audit or mark it # operator): ${cmd}`);
}
if (fails.length) { console.error('FAIL handover-drift\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS handover-drift — ${checked} documented commands resolve, every line of every block (${blocks.filter((b) => /#\s*operator/.test(b)).length} operator-side block(s) skipped)`);
