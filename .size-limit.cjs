// size-limit — K2 (operator 16 Dec, "Yes, all six"); since 20 Dec (operator: "Measure first load") the JS and CSS budgets
// measure what a FIRST VISIT to "/" downloads; the totals below count what his phone saves. The files come from
// scripts/audit/first-load.cjs, the same graph scripts/audit/bundle-budget.mjs checks for every route against 300 KB.
// Budgets in gzip bytes, measured on the real build output (npm run build first). Men on prepaid data pay for every
// byte: these only ever go down, except by a written operator decision. The crisis card's 50 KB (raw, no gzip, no JS) is the LOCKED limit from CLAUDE.md §2.
const path = require('node:path');
const { firstLoadFiles, savedFiles } = require('./scripts/audit/first-load.cjs');
const first = firstLoadFiles(__dirname, '/');
const inBuild = (files) => files.map((f) => path.join(__dirname, '.svelte-kit', 'output', 'client', f));
const kept = savedFiles(__dirname);
const saved = { js: inBuild(kept.js), css: inBuild(kept.css) };
module.exports = [
  // Operator, 23 Dec 2026 ("Raise to 140 kB"): 132 → 140 kB. Every page address adds about 40 bytes to this first visit
  // (the list of addresses the app loads with Home), and at 131,992 of 132,000 no new page fitted (ledger F55).
  { name: 'First load of "/" — JS', path: first.js, gzip: true, limit: '140 kB' },
  { name: 'First load of "/" — CSS', path: first.css, gzip: true, limit: '18 kB' },
  // Operator, 23 Dec 2026 ("Save only those pages"): the totals of 22 Dec (520 and 96 kB) now count what the service worker
  // saves on his phone: Home and every page that works with no signal (config/saved-pages.v0.json), with what those pages
  // load later. A page he never opens costs him nothing; bundle-budget still holds every page's own first load to 300 KB.
  // Operator, 1 Jan 2027 ("Raise to 560 kB"): with every branch's real pages joined in, what is saved came to 544 kB (ledger L1164).
  { name: 'Saved on his phone — JS', path: saved.js, gzip: true, limit: '560 kB' },
  { name: 'Saved on his phone — CSS', path: saved.css, gzip: true, limit: '96 kB' },
  { name: 'Crisis card (raw, LOCKED ≤50 KB)', path: 'src/lib/generated/crisis-card.html', gzip: false, brotli: false, limit: '50 kB' }
];
