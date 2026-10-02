#!/usr/bin/env node
/**
 * dev-cert — L77: a throwaway, self-signed TLS certificate for `localhost`, so the browser tests run over
 * HTTPS like production does. WebKit (desktop Safari and the iPhone project) drops `Secure` cookies on
 * plain http://localhost, and the session cookie is `Secure` by design (src/lib/server/http.ts) — the fix
 * is to test over HTTPS, never to relax the cookie.
 *
 * Writes .certs/localhost.key and .certs/localhost.crt (git-ignored) with the system's `openssl`; reuses
 * them while they have more than a day left. TEST ONLY: nothing trusts this certificate — Playwright is
 * told to accept it (`ignoreHTTPSErrors`) — and it is never used by the deployed app.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const CERT_DIR = '.certs';

/** @returns {{ key: string, cert: string }} absolute paths */
export function ensureDevCert(root = process.cwd()) {
  const dir = path.join(root, CERT_DIR);
  const key = path.join(dir, 'localhost.key');
  const cert = path.join(dir, 'localhost.crt');
  if (fs.existsSync(key) && fs.existsSync(cert)) {
    try {
      execFileSync('openssl', ['x509', '-checkend', '86400', '-noout', '-in', cert], { stdio: 'ignore' });
      return { key, cert };
    } catch { /* expiring or unreadable: make a new one */ }
  }
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256', '-nodes',
    '-keyout', key, '-out', cert, '-days', '30',
    '-subj', '/CN=localhost',
    '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'
  ], { stdio: 'ignore' });
  return { key, cert };
}

if (process.argv[1]?.endsWith('dev-cert.mjs')) {
  const { cert } = ensureDevCert();
  console.log(`dev-cert: ${cert}`);
}
