// size-limit — K2 (operator 16 Dec, "Yes, all six"); since 20 Dec (operator: "Measure first load") the JS and CSS budgets
// measure what a FIRST VISIT to "/" downloads, not every lazily loaded route added together. The files come from
// scripts/audit/first-load.cjs, the same graph scripts/audit/bundle-budget.mjs checks for every route against 300 KB.
// Budgets in gzip bytes, measured on the real build output (npm run build first). Men on prepaid data pay for every
// byte: these only ever go down. The crisis card's 50 KB (raw, no gzip, no JS) is the LOCKED limit from CLAUDE.md §2.
const { firstLoadFiles } = require('./scripts/audit/first-load.cjs');
const first = firstLoadFiles(__dirname, '/');
module.exports = [
  { name: 'First load of "/" — JS', path: first.js, gzip: true, limit: '142 kB' },
  { name: 'First load of "/" — CSS', path: first.css, gzip: true, limit: '18 kB' },
  { name: 'Crisis card (raw, LOCKED ≤50 KB)', path: 'src/lib/generated/crisis-card.html', gzip: false, brotli: false, limit: '50 kB' }
];
