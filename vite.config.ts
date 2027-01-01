import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-node';
import { defineConfig } from 'vite';
import fs from 'node:fs';
import { testKitDir } from './tools/vite/test-kit-dir.mjs';
import { clientCopy } from './tools/vite/client-copy.mjs';
import { clientNotes } from './tools/vite/client-notes.mjs';
import { savedFilesPlugin } from './tools/vite/saved-files.mjs';
import { shortNames } from './tools/vite/short-names.mjs';
import { mockupLean } from './tools/vite/mockup-lean.mjs';
import { firstLookPlugin } from './tools/vite/first-look.mjs';
import { earlyFilesPlugin } from './tools/vite/early-files.mjs';
import { requestLines } from './tools/vite/request-lines.mjs';

// L77: the browser tests run over HTTPS (WebKit drops Secure cookies on http://localhost). Set only by
// playwright.config.ts for the test server; the deployed app terminates TLS at the host, not here.
const tlsDir = process.env.E2E_TLS_DIR;
const https = tlsDir
  ? { key: fs.readFileSync(`${tlsDir}/localhost.key`), cert: fs.readFileSync(`${tlsDir}/localhost.crt`) }
  : undefined;

export default defineConfig({
  plugins: [
    // L727: the browser gets only the words of config/copy-overrides.v0.json, not their paper trail (size budget)
    clientCopy(),
    clientNotes(), // G39: nor the internal notes in the config files it names
    savedFilesPlugin(), // which scripts and styles the phone saves (config/saved-pages.v0.json)
    shortNames(), // L1122
    mockupLean(), // L1126
    firstLookPlugin(), // L1602: what a man sent is kept, even when his phone gives up before his turn
    earlyFilesPlugin(), // F390: Home's list names a page's style files, not its scripts
    // L739: off unless the browser tests ask for it
    requestLines(),
    // SvelteKit 3 (L722): svelte.config.js is gone; its settings are passed to the plugin, with no `kit` wrapper.
    sveltekit({
      adapter: adapter(),
      // L752: test runs on different databases must not share SvelteKit's generated folder
      outDir: testKitDir(process.env),
      // L722: SvelteKit 3 removed the $lib shortcut (new default: #lib). Kept by alias so this upgrade touches no import;
      // moving 138 files to #lib is its own change.
      alias: { $lib: 'src/lib' },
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
