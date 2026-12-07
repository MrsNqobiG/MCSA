// L647 — operator, 28 Nov: sign-out AND account deletion wipe everything user-linked on the phone EXCEPT the offline crisis
// card and the app shell. Before this, deletion deleted EVERY cache (the help card too) and unregistered the service
// worker, so after deleting his account a man with no signal had no numbers. One rule now serves both paths.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { HELP_CACHE, SHELL_PREFIX, PRIVATE_PAGES, cachesToWipe } from '../../src/lib/device-wipe.js';

describe('which caches a sign-out or a deletion removes', () => {
  it('keeps the crisis card and the app shell, removes everything else', () => {
    const keys = ['mcsa-help-v1', 'mcsa-shell-1795870000000', 'mcsa-art-v1', 'some-old-cache', 'mcsa-shell-old'];
    expect(cachesToWipe(keys).sort()).toEqual(['mcsa-art-v1', 'some-old-cache'].sort());
  });
  it('an empty or odd list is fine', () => {
    expect(cachesToWipe([])).toEqual([]);
    expect(cachesToWipe(['mcsa-help-v1'])).toEqual([]);
    expect(cachesToWipe(['mcsa-help-v10', 'xmcsa-shell-1'])).toEqual(['mcsa-help-v10', 'xmcsa-shell-1']); // exact names only
  });
  it('the names match the service worker (drift guard)', () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
    expect(sw).toContain(`const HELP = '${HELP_CACHE}'`);
    expect(sw).toContain('const SHELL = `' + SHELL_PREFIX + '${version}`');
  });
  it('MockupApp uses the one rule for both paths and never unregisters the worker or clears every cache', () => {
    const app = fs.readFileSync('src/lib/MockupApp.svelte', 'utf8');
    expect(app).toContain('cachesToWipe(');
    expect(app).not.toMatch(/\.unregister\(\)/);
    expect(app).not.toMatch(/keepCrisisCard/);
    expect(app).not.toMatch(/for \(const k of await caches\.keys\(\)\) await caches\.delete\(k\)/);
  });
  it('L654: the private pages are removed from every kept shell, and they are exactly the private pages the worker keeps', () => {
    const app = fs.readFileSync('src/lib/MockupApp.svelte', 'utf8');
    expect(app).toMatch(/for \(const p of PRIVATE_PAGES\) await c\.delete\(p\)/);
    const kept = fs.readFileSync('src/service-worker.ts', 'utf8').match(/const KEPT_PAGE = \/\^\\\/\(([^)]*)\)/)?.[1] ?? '';
    for (const p of PRIVATE_PAGES) expect(kept.split('|'), p).toContain(p.slice(1));
    expect([...PRIVATE_PAGES].sort()).toEqual(['/goals', '/journal']);
  });
  it('the approved device storage policy says the same as the code (gate 3: it said the opposite)', () => {
    const policy = fs.readFileSync('docs/gate0/05-device-storage-policy.md', 'utf8');
    expect(policy).not.toMatch(/clear all Cache Storage/);
    expect(policy).not.toMatch(/the crisis card included/);
    for (const kept of [HELP_CACHE, SHELL_PREFIX, 'mcsa-journal', 'mcsa-goals', 'mcsa.private.wipe-pending.v1']) expect(policy, kept).toContain(kept);
    expect(fs.readFileSync('operator/OPERATOR_ANSWERS_2026-11-08.md', 'utf8')).toContain('sign out keeps crisis card');
  });
});
