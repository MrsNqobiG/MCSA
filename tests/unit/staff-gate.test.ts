import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { staffGate, gateResponse, normalisePath, refusalEvent, makeRefusalLimiter } from '../../src/lib/server/staff-gate';
import { isStaff, type StaffRole } from '../../src/lib/server/authz';
import { MODERATORS } from '../../src/lib/server/reports';
import { palette } from '../../src/lib/generated/tokens';
import { STRINGS, STAFF_KEYS, LOCALES, UNREVIEWED_FOOTNOTE } from '../../src/lib/generated/i18n';

const adminGate = (p: string, s: App.Locals['session']) => staffGate(p, s, 'GET');
const R403 = { status: 403, area: 'admin' } as const;
const R303 = { status: 303, location: '/mfa/enrol', area: 'admin' } as const;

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
      expect(adminGate(p, s), `${p} as ${s?.role ?? 'signed out'}`).toEqual(R403);
    }
  });

  it('sends an admin without a second factor to enrol, exactly as requireStaff does', () => {
    expect(adminGate('/admin/security', sess('admin', { mfaEnrolled: false }))).toEqual(R303);
  });

  it('lets an enrolled admin through to the page (which still checks for itself)', () => {
    for (const p of ADMIN_PATHS) expect(adminGate(p, sess('admin')), p).toBeNull();
  });

  it('touches nothing outside the staff areas, including /admin lookalike paths', () => {
    // '/%2561dmin/chain' is DOUBLE-encoded: decoded once it is '/%61dmin/chain', which the router never sends to /admin
    for (const p of ['/', '/help', '/api/health', '/administrator', '/admins', '/adminx/chain', '/privacy/admin', '/%2561dmin/chain', '/admin%2Fx', '/%2Fadmin'])
      for (const s of [...NON_ADMIN, sess('admin')]) expect(adminGate(p, s), `${p} as ${s?.role ?? 'signed out'}`).toBeNull();
  });

  it('the hook asks the gate after the session is read and before any route runs (source check)', () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const session = src.indexOf('event.locals.session = await getSession(');
    const gate = src.indexOf('staffGate(');
    const resolve = src.indexOf('await resolve(event');
    expect(session).toBeGreaterThan(-1);
    expect(gate, 'the hook calls staffGate').toBeGreaterThan(session);
    expect(gate, 'before resolve').toBeLessThan(resolve);
  });

  // ---- L375: the gate's answers (full quality gate on L374: 1 blocker, 3 major, 19 minor) ----
  const ctx = (o: Partial<Parameters<typeof gateResponse>[1]> = {}) => ({ method: 'GET', isDataRequest: false, isAction: false, signedIn: false, lookupFailed: false, ...o });
  const html = async (r: Response) => (await r.text());
  const firstLinkHref = (h: string) => (h.match(/<a\b[^>]*href="([^"]*)"/) ?? [])[1];

  it('every answer is private, no-store and carries the hook marker', async () => {
    for (const g of [R403, R303]) for (const c of [ctx(), ctx({ isDataRequest: true }), ctx({ isAction: true, method: 'POST' }), ctx({ lookupFailed: true })]) {
      const r = gateResponse(g, c);
      expect(r.headers.get('cache-control')).toBe('private, no-store');
      expect(r.headers.get('x-mcsa-gate')).toBe('admin');
    }
  });

  it('the refusal page: help link FIRST, then the reason, then one next step (sign in / back to the start)', async () => {
    const out = await html(gateResponse(R403, ctx()));
    expect(firstLinkHref(out)).toBe('/help');
    expect(out).toContain('href="/signin"');
    const inUser = await html(gateResponse(R403, ctx({ signedIn: true })));
    expect(firstLinkHref(inUser)).toBe('/help');
    expect(inUser).toContain('href="/"');
    expect(inUser).not.toContain('href="/signin"');
  });

  it('a refused POST says plainly that nothing was done and nothing was saved; a GET does not', async () => {
    expect(await html(gateResponse(R403, ctx({ method: 'POST' })))).toContain('Nothing was done. What you sent was not saved.');
    expect(await html(gateResponse(R403, ctx()))).not.toContain('Nothing was done');
  });

  it('a failed sign-in check is an honest 503, never "you are not signed in"', async () => {
    const r = gateResponse(R403, ctx({ lookupFailed: true, method: 'POST' }));
    expect(r.status).toBe(503);
    expect(r.headers.get('retry-after')).toBeTruthy();
    const out = await html(r);
    expect(out).toContain('could not check your sign-in');
    expect(out).toMatch(/Sorry/);
    expect(out, 'the one next step is the same page again, never away from his queue').toContain('<a class="go" href="">Try again</a>');
    expect(out).not.toContain('Back to the start');
    expect(out).toContain('Nothing was done. What you sent was not saved.');
    expect(out).not.toMatch(/not signed in/i);
    expect(firstLinkHref(out)).toBe('/help');
  });

  it("SvelteKit's own shapes for page data and enhanced form actions (no HTML into the client router)", async () => {
    const d403 = gateResponse(R403, ctx({ isDataRequest: true }));
    expect([d403.status, d403.headers.get('content-type')]).toEqual([403, 'application/json']);
    expect((await d403.json()).message).toMatch(/admins only/i);
    const d303 = gateResponse(R303, ctx({ isDataRequest: true }));
    expect(d303.status).toBe(200);
    expect(await d303.json()).toEqual({ type: 'redirect', location: '/mfa/enrol' });
    const a303 = gateResponse(R303, ctx({ isAction: true, method: 'POST' }));
    expect(await a303.json()).toEqual({ type: 'redirect', status: 303, location: '/mfa/enrol' });
    const a403 = gateResponse(R403, ctx({ isAction: true, method: 'POST' }));
    expect(a403.status).toBe(403);
    expect((await a403.json())).toMatchObject({ type: 'error', error: { message: expect.stringMatching(/nothing was done/i) } });
  });

  it("the page's one style block is allowed by hash and nothing else is (48 dp links under a strict policy)", async () => {
    const r = gateResponse(R403, ctx());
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
    const r = gateResponse(R303, ctx());
    expect([r.status, r.headers.get('location')]).toEqual([303, '/mfa/enrol']);
  });

  it('normalisePath is the one path reading for the gate and for no-store', () => {
    expect(normalisePath('/%61dmin//security')).toBe('/admin/security');
    expect(normalisePath('/%E0%A4%A')).toBe('/%E0%A4%A'); // malformed escape: judged raw, no throw
    expect(normalisePath('/admin%2Fx')).toBe('/admin%2Fx'); // %2F stays encoded, as in the router (decode_pathname)
    expect(normalisePath('/%2561dmin')).toBe('/%2561dmin'); // %25 stays encoded, as in the router
  });
});

/**
 * L377 (operator, 26 Nov: "Yes, all staff areas"; "Yes, audit event"; the refusal page in the website look, wording
 * through the i18n files). The hook's gate now covers /verify, /expert, /moderate and /review as it does /admin: a
 * route added later under any of them is refused to the wrong role even if its handler forgets requireStaff.
 * Session A's constraints for /expert are kept: a pending expert's GET still goes to the E3 wall, his POSTs are 403,
 * a verified expert without a second factor still goes to enrol. Written before the gate was widened.
 */
const ROLES: Record<string, readonly StaffRole[]> = {
  admin: ['admin'], verify: ['moderator', 'admin'], moderate: ['moderator', 'admin'], review: ['moderator', 'expert', 'admin'], expert: ['expert']
};
const pending = sess('expert', { expertStatus: 'pending' });
const EVERYONE: S[] = [null, sess('member'), pending, sess('expert', { expertStatus: 'verified' }), sess('moderator'), sess('admin')];
const variants = (a: string) => [`/${a}`, `/${a}/`, `/${a}/added-later/deep`, `/${a}/__data.json`, `//${a}`, `/${a}/./x`];
const who = (s: S) => (s ? `${s.role}/${s.expertStatus}` : 'signed out');

describe('deny by default on every staff area (L377)', () => {
  it('each area lets only its own roles through, on every path under it, for reads and writes', () => {
    for (const [area, roles] of Object.entries(ROLES)) for (const p of variants(area)) for (const s of EVERYONE) for (const m of ['GET', 'POST']) {
      const got = staffGate(p, s, m);
      if (isStaff(s, roles)) expect(got, `${m} ${p} as ${who(s)}`).toBeNull();
      else if (area === 'expert' && s === pending && m === 'GET') expect(got).toEqual({ status: 303, location: '/?screen=pro3', area });
      else expect(got, `${m} ${p} as ${who(s)}`).toEqual({ status: 403, area });
    }
  });

  it('a pending expert: a read of /expert still goes to the E3 wall, a write is refused, other areas refuse him', () => {
    expect(staffGate('/expert', pending, 'GET')).toEqual({ status: 303, location: '/?screen=pro3', area: 'expert' });
    expect(staffGate('/expert', pending, 'HEAD')).toEqual({ status: 303, location: '/?screen=pro3', area: 'expert' });
    for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) expect(staffGate('/expert', pending, m), m).toEqual({ status: 403, area: 'expert' });
    expect(staffGate('/review', pending, 'GET')).toEqual({ status: 403, area: 'review' });
  });

  it('verified staff without a second factor go to enrol in every area they may enter', () => {
    for (const [area, roles] of Object.entries(ROLES)) for (const role of roles) {
      const s = sess(role, { expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: false });
      expect(staffGate(`/${area}`, s, 'GET'), `${area} as ${role}`).toEqual({ status: 303, location: '/mfa/enrol', area });
    }
  });

  it('lookalike and non-staff paths are never gated: his pages, the help card, the APIs with their own rules', () => {
    for (const p of ['/', '/help', '/signin', '/recover', '/mfa', '/mfa/enrol', '/privacy', '/directory', '/expertise', '/experts', '/expert-x', '/verifyx', '/verification',
      '/moderator', '/moderated', '/reviews', '/reviewer', '/api/expert/status', '/api/expert/credentials', '/api/verify/credentials/1', '/api/crisis/tickets', '/x/expert', '/%2Fexpert', '/expert%2Fx'])
      for (const s of EVERYONE) for (const m of ['GET', 'POST']) expect(staffGate(p, s, m), `${m} ${p} as ${who(s)}`).toBeNull();
  });

  it("the gate's roles are each page's own requireStaff roles (read from the route files), so the two cannot drift", () => {
    const rolesIn = (file: string): string[][] => {
      const src = fs.readFileSync(file, 'utf8');
      return [...src.matchAll(/requireStaff\(locals, ([^,]+(?:\[[^\]]*\])?[^,]*),/g)].map((m) => {
        const x = m[1].trim();
        if (x.startsWith("['")) return [...x.matchAll(/'([a-z]+)'/g)].map((r) => r[1]);
        if (x.includes('MODERATORS')) return [...MODERATORS];
        const def = src.match(new RegExp(`const ${x}\\b[^=]*=\\s*\\[([^\\]]*)\\]`));
        if (!def) throw new Error(`${file}: cannot read the roles of ${x}`);
        return [...def[1].matchAll(/'([a-z]+)'/g)].map((r) => r[1]);
      });
    };
    for (const area of ['verify', 'moderate', 'review', 'expert']) {
      const found = rolesIn(`src/routes/${area}/+page.server.ts`);
      expect(found.length, `${area}: the page checks the role`).toBeGreaterThan(0);
      for (const roles of found) expect([...roles].sort(), `${area}`).toEqual([...ROLES[area]].sort());
    }
  });

  it('every answer carries its own area as the marker', () => {
    for (const area of Object.keys(ROLES)) expect(gateResponse({ status: 403, area } as never, { method: 'GET', isDataRequest: false, isAction: false, signedIn: true, lookupFailed: false }).headers.get('x-mcsa-gate')).toBe(area);
  });
});

describe('the refusal page: wording from the i18n files, the look from the tokens (L377)', () => {
  const ctx = { method: 'GET', isDataRequest: false, isAction: false, signedIn: true, lookupFailed: false };
  type T = Parameters<typeof gateResponse>[2];
  const page = (area: string, c: Partial<typeof ctx> & { pendingExpert?: boolean } = {}, table?: T) => gateResponse({ status: 403, area } as never, { ...ctx, ...c }, table).text();
  const text = (out: string) => out.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, '\n').split('\n').map((x) => x.trim()).filter(Boolean);

  it('every word on the page is an English string in the i18n table; none is typed into the code; each is marked NEEDS-SOURCE', async () => {
    expect(STAFF_KEYS.length).toBeGreaterThan(8);
    for (const k of STAFF_KEYS) {
      expect(STRINGS.EN[k]?.value, k).toBeTruthy();
      expect(STRINGS.EN[k].source, `${k}: the build's own wording waits for the operator`).toContain('NEEDS-SOURCE');
    }
    const cfg = JSON.parse(fs.readFileSync('config/i18n/staff.v0.json', 'utf8'));
    expect(cfg.note).toContain('⟦NEEDS-SOURCE');
    expect(cfg.note).toContain('COPY-UNREVIEWED');
    const table = new Set([...STAFF_KEYS.map((k) => STRINGS.EN[k].value), STRINGS.EN.need.value, UNREVIEWED_FOOTNOTE]);
    for (const area of Object.keys(ROLES)) for (const c of [{}, { signedIn: false }, { method: 'POST' }, { lookupFailed: true }, { pendingExpert: true }]) {
      const out = await page(area, c);
      for (const w of text(out)) expect(table.has(w), `"${w}" is in the i18n table`).toBe(true);
    }
    expect(await page('expert')).toContain(`<h1>${STRINGS.EN.staff_gate_title_expert.value}</h1>`);
    const src = fs.readFileSync('src/lib/server/staff-gate.ts', 'utf8');
    for (const k of STAFF_KEYS) expect(src.includes(STRINGS.EN[k].value), `${k} is not retyped in the code`).toBe(false);
  });

  it('the help link is the design\'s own "I need help now", first on the page', async () => {
    const out = await page('review');
    expect((out.match(/<a\b[^>]*href="([^"]*)"[^>]*>([^<]*)</) ?? []).slice(1)).toEqual(['/help', STRINGS.EN.need.value]);
  });

  it('a pending expert is told his account is not verified yet, not that he lacks the role', async () => {
    const out = await page('expert', { method: 'POST', pendingExpert: true });
    expect(out).toContain(STRINGS.EN.staff_gate_why_pending.value);
    expect(out).not.toContain(STRINGS.EN.staff_gate_why_signed_in.value);
  });

  it('today no other language has these strings: one English block, and the page says languages are missing', async () => {
    const out = await page('expert');
    expect(out.match(/<section /g)).toHaveLength(1);
    expect(out).toContain('<section lang="en">');
    expect(out).toContain(STRINGS.EN.staff_gate_languages_missing.value);
  });

  // a made-up table (TEST words, never shipped): what the page does the day a translator supplies strings
  const supplied = (review: string, v: string) => ({ value: v, display: review === 'REVIEWED' ? v : v + '*', review });
  const withLanguages = (full: string[], partial: string[], review = 'UNREVIEWED'): T => {
    const t: Record<string, Record<string, { value: string; display: string; review: string }>> = JSON.parse(JSON.stringify(STRINGS));
    for (const id of full) for (const k of STAFF_KEYS) t[id][k] = supplied(review, `${id}:${k}`);
    for (const id of partial) t[id].staff_gate_title_expert = supplied(review, `${id}:title`);
    return t as T;
  };

  it('a supplied language gets its own block, marked unreviewed with the footnote; a missing string in it is English, never invented', async () => {
    const out = await page('expert', {}, withLanguages(['isiZulu'], ['Afrikaans']));
    expect(out).toContain('<section lang="zu">');
    expect(out).toContain('<h1>isiZulu:staff_gate_title_expert*</h1>');
    expect(out).toContain('isiZulu:staff_gate_why_signed_in*');
    expect(out).toContain(`>${STRINGS.isiZulu.need.display}<`); // the design's own unreviewed help line, with its mark
    expect(out).toContain('<section lang="af"><p><a class="go" href="/help">I need help now</a></p><h1>Afrikaans:title*</h1><p>' + STRINGS.EN.staff_gate_why_signed_in.value + '</p>');
    expect(out).not.toContain('lang="tn"'); // nothing supplied for this page: no block, and the page says so
    expect(out).not.toContain('lang="xh"');
    expect(out).toContain(STRINGS.EN.staff_gate_languages_missing.value);
    expect(out).toContain(UNREVIEWED_FOOTNOTE);
  });

  it('when every language has every string, reviewed: five blocks, no mark on these strings, and no "missing" line', async () => {
    const all = LOCALES.map((l) => l.id).filter((id) => id !== 'EN');
    const t = withLanguages(all, [], 'REVIEWED') as unknown as Record<string, Record<string, { value: string; display: string; review: string }>>;
    for (const id of all) t[id].need = supplied('REVIEWED', `${id}:need`);
    const out = await page('expert', {}, t as T);
    expect(out.match(/<section /g)).toHaveLength(5);
    expect(out).not.toContain(STRINGS.EN.staff_gate_languages_missing.value);
    expect(out).not.toContain(UNREVIEWED_FOOTNOTE);
    expect(out).not.toContain('*');
  });

  it('the colours are the palette tokens (ink on white), flat: no shadow, blur or gradient', async () => {
    const out = await page('moderate');
    const css = (out.match(/<style>([\s\S]*?)<\/style>/) ?? [])[1] ?? '';
    expect(css).toContain(`color:${palette.INK}`);
    expect(css).toContain('background:#fff');
    expect(css).not.toMatch(/shadow|blur|gradient/);
    for (const hex of css.match(/#[0-9a-fA-F]{3,8}/g) ?? []) expect(['#fff', ...Object.values(palette)] as string[], hex).toContain(hex);
    expect(css).toMatch(/:focus-visible\{outline:/);
  });
});

describe('an audit event for a refused staff attempt (L377)', () => {
  const g = (area: string) => ({ status: 403, area }) as never;
  const A = '00000000-0000-4000-8000-000000000001';
  it("a signed-in account refused: who (account id) and which route (the method and the build's own route pattern); nothing else", () => {
    expect(refusalEvent(g('admin'), sess('member'), 'POST', false, '/admin/decrypt')).toEqual({ actor: A, eventType: 'staff.area_refused', meta: { route: '/admin/decrypt', method: 'POST' } });
    expect(refusalEvent(g('admin'), sess('member'), 'GET', false, '/admin/chain')!.meta.route).toBe('/admin/chain');
  });
  it('a path no route answers is "unmatched": his own text never reaches the log', () => {
    expect(refusalEvent(g('admin'), sess('member'), 'GET', false, null)!.meta).toEqual({ route: 'unmatched', method: 'GET' });
  });
  it('no event when nobody is signed in, when the gate redirected, or when the sign-in check itself failed', () => {
    expect(refusalEvent(g('expert'), null, 'GET', false, '/expert')).toBeNull();
    expect(refusalEvent({ status: 303, location: '/mfa/enrol', area: 'admin' }, sess('admin', { mfaEnrolled: false }), 'GET', false, '/admin')).toBeNull();
    expect(refusalEvent({ status: 303, location: '/?screen=pro3', area: 'expert' }, pending, 'GET', false, '/expert')).toBeNull();
    expect(refusalEvent(g('admin'), sess('member'), 'GET', true, '/admin')).toBeNull();
  });
  it('the method is one of a fixed list: an invented method never reaches the log', () => {
    expect(refusalEvent(g('admin'), sess('member'), 'PROPFIND<script>', false, '/admin')!.meta.method).toBe('OTHER');
  });
  it('the same refused request is written once in ten minutes; another one is always written', () => {
    const first = makeRefusalLimiter();
    expect(first('a GET /expert', 0)).toBe(true);
    expect(first('a GET /expert', 599_999)).toBe(false);
    expect(first('a POST /expert', 1)).toBe(true);
    expect(first('a GET /admin/decrypt', 1)).toBe(true);
    expect(first('b GET /expert', 2)).toBe(true);
    expect(first('a GET /expert', 600_001)).toBe(true);
  });
  it('the limiter never grows without bound', () => {
    const first = makeRefusalLimiter(100);
    for (let i = 0; i < 1000; i++) first('acct-' + i, i);
    expect(first.size()).toBeLessThanOrEqual(100);
  });
  it("the hook records the refusal in the gate branch with SvelteKit's route id, and never waits on the audit store", () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(src).toMatch(/void recordRefusal\(gate, event\.locals\.session, event\.request\.method, failed, event\.route\.id\)/);
    expect(src.indexOf('recordRefusal(')).toBeGreaterThan(src.indexOf('staffGate('));
    expect(src.indexOf('recordRefusal(')).toBeLessThan(src.indexOf('await resolve(event'));
  });
});
