// L432 — Admin home. Server-side authorisation (a non-admin never loads it), counts-and-states only, and every row
// links to a route that actually exists on this branch. Static checks (no DB); the e2e covers the signed-in render.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const server = fs.readFileSync('src/routes/admin/+page.server.ts', 'utf8');
const page = fs.readFileSync('src/routes/admin/+page.svelte', 'utf8');

describe('admin home', () => {
  it('is admin-only, server-side', () => {
    expect(server).toMatch(/requireStaff\(locals,\s*\['admin'\]/);
    expect(server).toContain("setHeaders({ 'cache-control': 'no-store' })");
  });
  it('shows counts and states only — no man\'s words are loaded', () => {
    // the load reads aggregate counts, never a post body, a check-in, a handle list, or decrypted content
    expect(server).not.toMatch(/decryptField|mood_enc|content_enc|\bbody\b|handle/);
  });
  it('help comes first', () => {
    expect(page.indexOf('HelpLink')).toBeGreaterThanOrEqual(0);
    expect(page.indexOf('<HelpLink')).toBeLessThan(page.indexOf('<main'));
  });
  it('every row links to a route that exists on this branch', () => {
    const hrefs = [...page.matchAll(/href[:=]\s*['"](\/[a-z/]+)['"]/g)].map((m) => m[1]).filter((h) => h.startsWith('/admin') || h === '/verify');
    expect(hrefs.length).toBeGreaterThanOrEqual(4);
    for (const h of new Set(hrefs)) {
      const route = path.join('src/routes', h, '+page.server.ts');
      const alt = path.join('src/routes', h, '+page.svelte');
      const list = path.join('src/routes', h, '[[page]]', '+page.server.ts'); // G65: an address that lists its demos
      expect([route, alt, list].some((f) => fs.existsSync(f)), `${h} has no route`).toBe(true);
    }
  });
  it('uses no hardcoded hex (tokens only)', () => {
    expect(page).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
