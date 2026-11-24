import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { adminGate } from '../../src/lib/server/admin-gate';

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
  '/%61dmin/chain', '/%2561dmin'.replace('%25', '%'), '//admin/chain', '/admin/./security'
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
    for (const p of ['/', '/help', '/verify', '/moderate', '/expert', '/api/health', '/administrator', '/admins', '/adminx/chain', '/privacy/admin'])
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
});
