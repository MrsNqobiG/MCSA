import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';

/**
 * 9 Nov (operator): prove over the demo LINK, with the phone's network cut, which offline features work; and that the
 * link refuses anyone without the password while /help stays open. Runs against the address the operator's window
 * printed (LINK_URL), never starts a server, and writes only synthetic rows to the demo database (reset before the show,
 * docs/runbooks/demo-usb-rehearsal.md). The password comes from the git-ignored log, never from this file.
 * Usage: LINK_URL=https://<name>.trycloudflare.com npx playwright test -c tests/demo/playwright.link.config.ts
 */
const MAIN = 'C:/Users/nqobi/Projects/MCSA-v2';
const password = fs.readFileSync(`${MAIN}/scripts/dev/demo-link-password.log`, 'utf8').trim(); // throws if missing: never an empty password
if (!password) throw new Error('the link password log is empty');
if (!process.env.LINK_URL) throw new Error('LINK_URL is not set: give the address the link window printed with READY');

export default defineConfig({
  testDir: '.',
  testMatch: /link-.*\.spec\.ts$/,
  workers: 1,
  timeout: 90_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.LINK_URL,
    httpCredentials: { username: 'demo', password },
    serviceWorkers: 'allow',
    trace: 'off', screenshot: 'off', video: 'off', // a trace would record the typed passphrase and the Authorization header
    ...devices['Pixel 7'] // Android Chrome emulation: the operator's phone is Android; this is NOT a real phone
  }
});
