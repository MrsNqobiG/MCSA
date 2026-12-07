# Integration and CI: status (7 Dec 2026) — RESUMED (operator 8 Dec, via supervisor)
- **On origin build/evidence:** 6b12717. Pushed since the pause: L917/L917b/L916b, L917c (majors 3–4 recorded open, per the operator), L918–L921.
- **L918 Chromium e2e shards** (3, every push): run 47937597849 — 159 + 129 + 142 passed; 1 failure = pre-existing text-spacing at 320 px.
- **L919 OSV-Scanner** (v2.7.1, SHA-256 pinned): finds 10 advisories, 8 medium / 2 low, all DEV deps: fast-uri 3.1.8, minimatch 10.2.6, qs 6.15.1. Fixing needs a dependency change → **operator stop (§12.3)**; npm audit passes (it does not list them).
- **L920 macOS WebKit** (manual only) and **L921 Android emulator crisis card** (nightly + manual): written and ci-pins-guarded; neither can run until the workflow files are on main. Android: unverified that the API 30 image ships Chrome.
- **In gate now, not pushed:** L922 — gameday "connections dropped mid-claim" crashed the server (a checked-out pg client had no 'error' listener → help WITHOUT numbers). Fix in db.ts; RED test in tier1/db-pool-drop; gameday all PASS locally.
- **Still failing, not mine:** screens gallery "duplicate screen keys" (Screens); text-spacing (experts, 320 px); scorecard.
- **Merges:** none — no branch reports gated. Order: foundations (incl. wip/privacy-wipe-together, Crisis) → Screens.
- **For the operator:** OSV dev-dep upgrades (yes/no); re-gate 11: CDN/edge in front of Fly passing X-MCSA-App? Fly machines in a rolling deploy?
