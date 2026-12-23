// Lighthouse CI — K2 (operator 16 Dec, "Yes, all six"). Mobile emulation with Lighthouse's default slow-4G and 4x CPU
// throttling: a mid-range Android on prepaid data. Reports stay on this machine / the CI artifact (target filesystem);
// nothing is sent to any outside server. Start the built app first (MCSA_LH_BASE, default http://localhost:3000).
const base = process.env.MCSA_LH_BASE ?? 'http://localhost:3000';
function budgets() {
  return {
    'categories:performance': ['error', { minScore: 0.9 }],
    'categories:accessibility': ['error', { minScore: 1 }],
    'categories:best-practices': ['error', { minScore: 0.95 }],
    'categories:seo': ['warn', { minScore: 0.9 }],
    'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
    'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
    'total-blocking-time': ['error', { maxNumericValue: 200 }]
  };
}
module.exports = {
  ci: {
    collect: {
      url: ['/', '/help', '/directory', '/signin', '/recover'].map((p) => base + p),
      numberOfRuns: 3,
      chromePath: process.env.CHROME_PATH,
      settings: { chromeFlags: '--headless=new --no-sandbox' }
    },
    assert: {
      // One set of hard budgets for every page (K3: the home hero now paints from the server's HTML, so home is held
      // to the same bar again). LHCI's default aggregation judges each number by the best of the runs; the ledger
      // records every run's values, so a slow first (cold) run is reported, not hidden.
      // L731: home is held to the same budgets as every page again. L720/L721 had made its largest-contentful-paint and
      // performance score advisory while it was slow. scripts/audit/ci-pins.mjs refuses any budget softened again.
      assertMatrix: [{ matchingUrlPattern: '.*', assertions: budgets() }]
    },
    upload: { target: 'filesystem', outputDir: 'test-results/lhci' }
  }
};
