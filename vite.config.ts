import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-node';
import { defineConfig } from 'vitest/config'; // L909b: Vite 8's type has no test block; Vitest's adds it
import fs from 'node:fs';

// L77: the browser tests run over HTTPS (WebKit drops Secure cookies on http://localhost). Set only by
// playwright.config.ts for the test server; the deployed app terminates TLS at the host, not here.
const tlsDir = process.env.E2E_TLS_DIR;
const https = tlsDir
  ? { key: fs.readFileSync(`${tlsDir}/localhost.key`), cert: fs.readFileSync(`${tlsDir}/localhost.crt`) }
  : undefined;

export default defineConfig({
  // L909b (Kit 3): svelte.config.js is no longer read; the SvelteKit config is passed to the plugin here (moved verbatim)
  plugins: [
    sveltekit({
      adapter: adapter(),
      // L909b: Kit 3 renamed $lib to #lib; keeping $lib via the alias option (DEPRECATED in Kit 3, to be removed: move to #lib
      // and $app/env/private before the next Kit minor — open item) avoids rewriting every import, and the
      // Semgrep rules / audits that match '$lib/...' paths keep matching
      alias: { $lib: 'src/lib' },
      // L909d/L909e: Kit 3 would register the worker as an ES module; static/sw-register.js registers it as a classic script
      serviceWorker: { register: false },
      // L909d: Kit 3's default polls /_app/version.json hourly (Kit 2: 0). No polling loops (CLAUDE.md §9). The focus and
      // visibility checks Kit 3 also runs cannot be configured off: the worker answers them for pages it controls (L909f)
      version: { pollInterval: 0 },
      // L63: a default of 'self' for every resource type, each named. Scripts stay 'self' + SvelteKit's
      // per-response nonce, never 'unsafe-inline' (CLAUDE.md §4). Styles allow inline because the design
      // is ~600 inline style attributes (the converted mock-up); style injection cannot run script.
      // No third party anywhere: no CDN, font, analytics or frame host is allowed, by construction.
      csp: {
        directives: {
          'default-src': ['self'],
          'script-src': ['self'],
          'style-src': ['self', 'unsafe-inline'],
          'img-src': ['self'],
          'font-src': ['self'],
          'connect-src': ['self'],
          'worker-src': ['self'],
          'manifest-src': ['self'],
          'form-action': ['self'],
          'frame-ancestors': ['none'],
          'object-src': ['none'],
          'base-uri': ['self']
        }
      }
    })
  ],
  server: { https },
  preview: { https },
  // L909h (operator, 30 Nov: worker floor "ES2017: Chrome 55+"): Kit builds the crisis-card worker in its own environment.
  // es2017 lowers ?., ?? and object spread; Kit's own prelude assigns to `globalThis` (Chrome 71+), so a one-line banner
  // defines it from `self` where it is missing. tests/unit/kit3-config.test.ts parses the built worker as ES2017.
  environments: {
    serviceWorker: {
      build: {
        target: 'es2017',
        rolldownOptions: { output: { banner: "typeof globalThis==='undefined'&&(self.globalThis=self);" } }
      }
    }
  },
  build: {
    // this machine runs near its RAM ceiling; gzip-size reporting is what the
    // bundle-budget audit does anyway (scripts/audit/bundle-budget.mjs)
    reportCompressedSize: false
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/tier1/**/*.test.ts'],
    // Tier-1 suites share one real database, and two of them (LF1, AD1) revoke the audit role's
    // INSERT for a moment — run files one at a time so no other suite's audit write lands in that window
    fileParallelism: false,
    // L74b: these are correctness tests against a real database, and several sign accounts up (argon2id is
    // deliberately slow). Vitest's 5 s default tripped once on this laptop (a notifications test at 5,032 ms,
    // passing in well under a second when re-run) — a timeout is not a finding about the code. 20 s keeps a
    // genuinely hung test failing while ending false alarms on slow hardware.
    testTimeout: 20_000,
    passWithNoTests: false
  }
});
