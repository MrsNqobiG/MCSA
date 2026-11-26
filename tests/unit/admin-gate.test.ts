import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { adminGate, gateResponse, normalisePath } from '../../src/lib/server/admin-gate';

/**
 * L374 (supervisor-approved after the L371 quality gate; CLAUDE.md §2 deny-by-default RBAC, "server-side authorisation
 * on every expert/moderator surface — UI hiding is never access control"). Every page, form action, data request and
 * endpoint under /admin used to be guarded only by each handler remembering to call requireStaff(['admin']). Now the
 * hook refuses a non-admin for EVERY /admin path before any route runs — including routes added later and paths that
 * match no route at all. The decision is the same one requireStaff makes (same pure functions from authz.ts): a
 * non-admin (signed out, member, pending or verified expert, moderator) gets 403; an admin without a second factor is
 * sent to enrol; an enrolled admin passes. Nothing outside /admin is touched. Written before the gate.
 */
type S = App.Locals['session'];
const sess = (role: string, extra: Record<string, unknown> = {}): S => ({ accountId: '00000000-0000-4000-8000-000000000001', role, expertStatus: 'none', mfaEnrolled: true, ...extra }) as unknown as S;

const ADMIN_PATHS = [
  '/admin', '/admin/', '/admin/chain', '/admin/decrypt', '/admin/security', '/admin/security/verify',
  '/admin/security/evidence', '/admin/security/__data.json', '/admin/not-built-yet/deep/page',
  '/%61dmin/chain', '//admin/chain', '/admin/./security'
];
const NON_ADMIN = [null, sess('member'), sess('expert', { expertStatus: 'pending' }), sess('expert', { expertStatus: 'verified' }), sess('moderator')];

describe('the /admin role gate at the hook (L374)', () => {
  it('refuses every non-admin on every /admin path, existing or not, with a marked 403', () => {
    for (const p of ADMIN_PATHS) for (const s of NON_ADMIN) {
      expect(adminGate(p, s), `${p} as ${s?.role ?? 'signed out'}`).toEqual({ status: 403 });
    }
  });

  it('sends an admin without a second factor to enrol, exactly as requireStaff does', () => {
    expect(adminGate('/admin/security', sess('admin', { mfaEnrolled: false }))).toEqual({ status: 303, location: '/mfa/enrol' });
  });

  it('lets an enrolled admin through to the page (which still checks for itself)', () => {
    for (const p of ADMIN_PATHS) expect(adminGate(p, sess('admin')), p).toBeNull();
  });

  it('touches nothing outside /admin, including lookalike paths', () => {
    // '/%2561dmin/chain' is DOUBLE-encoded: decoded once it is '/%61dmin/chain', which the router never sends to /admin
    for (const p of ['/', '/help', '/verify', '/moderate', '/expert', '/api/health', '/administrator', '/admins', '/adminx/chain', '/privacy/admin', '/%2561dmin/chain', '/admin%2Fx', '/%2Fadmin'])
      for (const s of [...NON_ADMIN, sess('admin')]) expect(adminGate(p, s), `${p} as ${s?.role ?? 'signed out'}`).toBeNull();
  });

  it('the hook asks the gate after the session is read and before any route runs (source check)', () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const session = src.indexOf('event.locals.session = await getSession(');
    const gate = src.indexOf('adminGate(');
    const resolve = src.indexOf('await resolve(event');
    expect(session).toBeGreaterThan(-1);
    expect(gate, 'the hook calls adminGate').toBeGreaterThan(session);
    expect(gate, 'before resolve').toBeLessThan(resolve);
  });

  // ---- L375: the gate's answers (full quality gate on L374: 1 blocker, 3 major, 19 minor) ----
  const ctx = (o: Partial<Parameters<typeof gateResponse>[1]> = {}) => ({ method: 'GET', isDataRequest: false, isAction: false, signedIn: false, lookupFailed: false, ...o });
  const html = async (r: Response) => (await r.text());
  const firstLinkHref = (h: string) => (h.match(/<a\b[^>]*href="([^"]*)"/) ?? [])[1];

  it('every answer is private, no-store and carries the hook marker', async () => {
    for (const g of [{ status: 403 } as const, { status: 303, location: '/mfa/enrol' } as const]) for (const c of [ctx(), ctx({ isDataRequest: true }), ctx({ isAction: true, method: 'POST' }), ctx({ lookupFailed: true })]) {
      const r = gateResponse(g, c);
      expect(r.headers.get('cache-control')).toBe('private, no-store');
      expect(r.headers.get('x-mcsa-gate')).toBe('admin');
    }
  });

  it('the refusal page: help link FIRST, then the reason, then one next step (sign in / back to the start)', async () => {
    const out = await html(gateResponse({ status: 403 }, ctx()));
    expect(firstLinkHref(out)).toBe('/help');
    expect(out).toContain('href="/signin"');
    const inUser = await html(gateResponse({ status: 403 }, ctx({ signedIn: true })));
    expect(firstLinkHref(inUser)).toBe('/help');
    expect(inUser).toContain('href="/"');
    expect(inUser).not.toContain('href="/signin"');
  });

  it('a refused POST says plainly that nothing was done and nothing was saved; a GET does not', async () => {
    expect(await html(gateResponse({ status: 403 }, ctx({ method: 'POST' })))).toContain('Nothing was done. What you sent was not saved.');
    expect(await html(gateResponse({ status: 403 }, ctx()))).not.toContain('Nothing was done');
  });

  it('a failed sign-in check is an honest 503, never "you are not signed in"', async () => {
    const r = gateResponse({ status: 403 }, ctx({ lookupFailed: true, method: 'POST' }));
    expect(r.status).toBe(503);
    expect(r.headers.get('retry-after')).toBeTruthy();
    const out = await html(r);
    expect(out).toContain('could not check your sign-in');
    expect(out).toContain('Nothing was done. What you sent was not saved.');
    expect(out).not.toMatch(/not signed in/i);
    expect(firstLinkHref(out)).toBe('/help');
  });

  it("SvelteKit's own shapes for page data and enhanced form actions (no HTML into the client router)", async () => {
    const d403 = gateResponse({ status: 403 }, ctx({ isDataRequest: true }));
    expect([d403.status, d403.headers.get('content-type')]).toEqual([403, 'application/json']);
    expect((await d403.json()).message).toMatch(/admins only/i);
    const d303 = gateResponse({ status: 303, location: '/mfa/enrol' }, ctx({ isDataRequest: true }));
    expect(d303.status).toBe(200);
    expect(await d303.json()).toEqual({ type: 'redirect', location: '/mfa/enrol' });
    const a303 = gateResponse({ status: 303, location: '/mfa/enrol' }, ctx({ isAction: true, method: 'POST' }));
    expect(await a303.json()).toEqual({ type: 'redirect', status: 303, location: '/mfa/enrol' });
    const a403 = gateResponse({ status: 403 }, ctx({ isAction: true, method: 'POST' }));
    expect(a403.status).toBe(403);
    expect((await a403.json())).toMatchObject({ type: 'error', error: { message: expect.stringMatching(/nothing was done/i) } });
  });

  it("the page's one style block is allowed by hash and nothing else is (48 dp links under a strict policy)", async () => {
    const r = gateResponse({ status: 403 }, ctx());
    const out = await html(r);
    const css = (out.match(/<style>([\s\S]*?)<\/style>/) ?? [])[1];
    expect(css, 'the page has its style block').toBeTruthy();
    expect(css).toMatch(/min-height:\s*48px/);
    const want = "'sha256-" + createHash('sha256').update(css!).digest('base64') + "'";
    const csp = r.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain('style-src ' + want);
    expect(csp).not.toMatch(/unsafe-inline|script-src [^;]*'self'/);
  });

  it('the raw 303 for a plain page request goes to enrolment', () => {
    const r = gateResponse({ status: 303, location: '/mfa/enrol' }, ctx());
    expect([r.status, r.headers.get('location')]).toEqual([303, '/mfa/enrol']);
  });

  it('normalisePath is the one path reading for the gate and for no-store', () => {
    expect(normalisePath('/%61dmin//security')).toBe('/admin/security');
    expect(normalisePath('/%E0%A4%A')).toBe('/%E0%A4%A'); // malformed escape: judged raw, no throw
    expect(normalisePath('/admin%2Fx')).toBe('/admin%2Fx'); // %2F stays encoded, as in the router (decode_pathname)
    expect(normalisePath('/%2561dmin')).toBe('/%2561dmin'); // %25 stays encoded, as in the router
  });
});
