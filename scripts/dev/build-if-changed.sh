#!/usr/bin/env bash
# Local speed-up only (never used in CI): run `npm run build` only when something the build reads has changed since
# the last build here. The stamp is a hash of every tracked or new file under src/, static/ and the build config,
# by CONTENT (so an edit that is undone still matches, and a changed file never does). Delete build/ to force a build.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
stamp=build/.src-hash
now=$( { git ls-files -co --exclude-standard -- src static svelte.config.js vite.config.ts package-lock.json tsconfig.json \
  | LC_ALL=C sort | while IFS= read -r f; do [ -f "$f" ] && printf '%s  %s\n' "$(sha256sum < "$f" | cut -c1-64)" "$f"; done; } | sha256sum | cut -c1-64)
if [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$now" ]; then echo "build: unchanged since last build, skipped"; exit 0; fi
mkdir -p node_modules/.cache; log=node_modules/.cache/build.log
npm run build --silent > "$log" 2>&1 || { tail -40 "$log"; echo "build: FAILED (full log: $log)"; exit 1; }
echo "$now" > "$stamp"
echo "build: rebuilt"
