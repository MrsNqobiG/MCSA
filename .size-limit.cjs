// size-limit — K2 (operator 16 Dec, "Yes, all six"); since 20 Dec (operator: "Measure first load") the JS and CSS budgets
// measure what a FIRST VISIT to "/" downloads; the totals below cover every route added together. The files come from
// scripts/audit/first-load.cjs, the same graph scripts/audit/bundle-budget.mjs checks for every route against 300 KB.
// Budgets in gzip bytes, measured on the real build output (npm run build first). Men on prepaid data pay for every
// byte: these only ever go down, except by a written operator decision. The crisis card's 50 KB (raw, no gzip, no JS) is the LOCKED limit from CLAUDE.md §2.
const { firstLoadFiles } = require('./scripts/audit/first-load.cjs');
const first = firstLoadFiles(__dirname, '/');
const imm = '.svelte-kit/output/client/_app/immutable';
module.exports = [
  { name: 'First load of "/" — JS', path: first.js, gzip: true, limit: '132 kB' },
  { name: 'First load of "/" — CSS', path: first.css, gzip: true, limit: '18 kB' },
  // Operator, 22 Dec 2026 ("Keep both limits"): the totals stay in the gate too, raised from 250 and 34 kB for this
  // branch's 169 pages. The service worker saves every built file, so the total reaches his phone as well.
  // Operator, 23 Dec 2026 ("Raise to 600 and 115"): totals raised from 520 and 96 kB for the remaining recovered pages (G48).
  { name: 'All client JS', path: `${imm}/**/*.js`, gzip: true, limit: '600 kB' },
  { name: 'All client CSS', path: `${imm}/**/*.css`, gzip: true, limit: '115 kB' },
  { name: 'Crisis card (raw, LOCKED ≤50 KB)', path: 'src/lib/generated/crisis-card.html', gzip: false, brotli: false, limit: '50 kB' }
];
