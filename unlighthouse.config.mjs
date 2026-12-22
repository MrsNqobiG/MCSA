// Unlighthouse — K2 (operator 16 Dec, "Yes, all six"). Crawls every page the app links to and runs Lighthouse on each,
// mobile, so no page is left unchecked (Lighthouse CI covers five key pages with hard budgets; this covers the rest).
// Local only: reports go to test-results/unlighthouse; nothing is uploaded. Start the built app first.
// Run: npx unlighthouse --config-file unlighthouse.config.mjs   (or unlighthouse-ci for pass/fail with the budgets)
export default {
  site: process.env.MCSA_LH_BASE ?? 'http://localhost:3000',
  // Every page a signed-out visitor can open (the app draws its links on the phone, so crawling finds only 4).
  // Staff and signed-in pages are covered by tests/e2e/a11y.spec.ts with real sign-ins.
  urls: ['/', '/help', '/access', '/directory', '/firesides', '/goals', '/journal', '/privacy/access', '/recover', '/signin', '/tools'],
  outputPath: 'test-results/unlighthouse',
  scanner: { device: 'mobile', throttle: true, samples: 1, sitemap: false, robotsTxt: false },
  // One page at a time: parallel scans share the CPU and make scores noisy (seen 0.48 vs 0.85 for the same page).
  puppeteerClusterOptions: { maxConcurrency: 1 },
  puppeteerOptions: { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] },
  ci: { budget: { performance: 90, accessibility: 100, 'best-practices': 95, seo: 90 }, buildStatic: true }
};
