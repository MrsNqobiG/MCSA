#!/usr/bin/env node
/**
 * L921 (operator, 7 Dec: Android emulator for the crisis card; 8 Dec: nightly and manual only). Runs on the CI host
 * against a booted Android emulator (adb on PATH) and the app's production build on http://localhost:4173 (adb reverse:
 * localhost is a secure context, so the service worker registers as in production).
 *
 *   node tools/android-card-check.mjs online    — open /help in Chrome; every crisis line must be on screen
 *   node tools/android-card-check.mjs offline   — (server stopped, Wi-Fi and data off) open /help again; same check
 *
 * The expected lines come from docs/extracted/crisis-lines.json (never typed). The screen is read with uiautomator, so
 * this checks what a man sees on the phone, not the DOM. Exit 1 on any missing line.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const phase = process.argv[2];
if (phase !== 'online' && phase !== 'offline') { console.error('usage: android-card-check.mjs online|offline'); process.exit(2); }
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 60_000 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = JSON.parse(fs.readFileSync(new URL('../docs/extracted/crisis-lines.json', import.meta.url), 'utf8'));
const digits = (s) => String(s).replace(/\D/g, '');

if (phase === 'online') {
  adb('reverse', 'tcp:4173', 'tcp:4173');
  // Chrome's first-run screens would cover the page (emulator images are debuggable builds, so the flags file is read)
  adb('shell', 'echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line');
  adb('shell', 'am', 'set-debug-app', '--persistent', 'com.android.chrome');
  adb('shell', 'am', 'force-stop', 'com.android.chrome');
} else {
  // adb reverse tunnels over USB/adb, not the network: remove it too, or a still-running server would answer
  adb('reverse', '--remove-all');
  adb('shell', 'svc', 'wifi', 'disable');
  adb('shell', 'svc', 'data', 'disable');
  adb('shell', 'am', 'force-stop', 'com.android.chrome');
}

const missingNow = () => {
  adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml');
  const xml = adb('shell', 'cat', '/sdcard/ui.xml');
  // whole digit runs only (spaces or dashes inside a number joined), so a short number never matches inside a longer one
  const runs = new Set([...xml.matchAll(/ (?:text|content-desc)="([^"]*)"/g)].flatMap((m) => m[1].replace(/(\d)[\s-]+(?=\d)/g, '$1').match(/\d+/g) ?? []));
  return lines.filter((l) => !runs.has(digits(l.number)));
};

adb('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', 'http://localhost:4173/help', 'com.android.chrome');
let missing = lines;
for (let i = 0; i < 12 && missing.length; i++) { await sleep(5_000); missing = missingNow(); }
// the service worker installs after the first load; give it time to cache the card before the offline leg
if (phase === 'online') await sleep(20_000);
if (missing.length) {
  console.log(`FAIL android-card ${phase}: ${missing.length} of ${lines.length} crisis lines not on screen: ${missing.map((l) => l.name).join(', ')}`);
  process.exit(1);
}
console.log(`PASS android-card ${phase}: all ${lines.length} crisis lines on screen in Chrome on the emulator`);
