// size-limit — K2 (operator 16 Dec, "Yes, all six"). Budgets in gzip bytes, measured on the real build output
// (npm run build first). Men on prepaid data pay for every byte: these only ever go down. The crisis card's 50 KB
// (raw, no gzip, no JS) is the LOCKED limit from CLAUDE.md §2.
const imm = '.svelte-kit/output/client/_app/immutable';
module.exports = [
  { name: 'App start (entry chunks)', path: `${imm}/entry/*.js`, gzip: true, limit: '5 kB' },
  { name: 'All client JS', path: `${imm}/**/*.js`, gzip: true, limit: '240 kB' },
  { name: 'All client CSS', path: `${imm}/**/*.css`, gzip: true, limit: '33 kB' },
  { name: 'Crisis card (raw, LOCKED ≤50 KB)', path: 'src/lib/generated/crisis-card.html', gzip: false, brotli: false, limit: '50 kB' }
];
