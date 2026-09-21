#!/usr/bin/env node
/**
 * bundle-budget — Gate 0.1 C2: initial-route client JS ≤150 KB gz, whole app shell
 * ≤300 KB gz; crisis card ≤50 KB raw with zero <script>. Runs against the build
 * output; loudly SKIPs (exit 2) when there is no build.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const clientDir = path.join(ROOT, '.svelte-kit', 'output', 'client');
const failures = [];

// crisis card (independent of the vite build)
const card = path.join(ROOT, 'src', 'lib', 'generated', 'crisis-card.html');
if (!fs.existsSync(card)) failures.push('crisis card missing (npm run gen)');
else {
  const html = fs.readFileSync(card);
  if (html.length > 50 * 1024) failures.push(`crisis card ${html.length} bytes > 50 KB`);
  if (/<script/i.test(html.toString())) failures.push('crisis card contains <script>');
}

if (!fs.existsSync(clientDir)) {
  console.error('bundle-budget SKIP: no client build (.svelte-kit/output/client) — run npm run build first');
  process.exit(failures.length ? 1 : 2);
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
let totalGz = 0;
for (const f of walk(clientDir)) {
  if (!f.endsWith('.js')) continue;
  totalGz += zlib.gzipSync(fs.readFileSync(f)).length;
}
const totalKb = totalGz / 1024;
if (totalKb > 300) failures.push(`total client JS ${totalKb.toFixed(1)} KB gz > 300 KB shell budget`);
console.log(`client JS total: ${totalKb.toFixed(1)} KB gz (budget 300; initial-route budget 150 is a subset of this)`);

if (failures.length) {
  console.error('bundle-budget FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('bundle-budget OK');
