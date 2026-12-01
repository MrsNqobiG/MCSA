import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { staffGate, gateResponse, normalisePath, refusalEvent, buildGateContext } from '../../src/lib/server/staff-gate';
import { isStaff, type StaffRole } from '../../src/lib/server/authz';
import { MODERATORS } from '../../src/lib/server/reports';
import { LOOK_STATIC_CSS, LOOK_STATIC_CSP_FONT_SRC } from '../../src/lib/generated/look-static';
import { STRINGS, LOCALES, UNREVIEWED_FOOTNOTE, INCOMPLETE_SUFFIX } from '../../src/lib/generated/i18n';
import { STAFF_KEYS, STAFF_STRINGS } from '../../src/lib/generated/staff-i18n';
// @ts-expect-error SvelteKit's own (untyped, internal) negotiate: the gate must answer as it does
import { negotiate as kitNegotiate } from '../../node_modules/@sveltejs/kit/src/utils/http.js';

const T = (k: string) => STAFF_STRINGS.EN[k].value;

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

  it('every refusal says nothing was done; only a refused write adds that what he sent was not saved', async () => {
    const post = await html(gateResponse(R403, ctx({ method: 'POST' })));
    expect(post).toContain(`<p>${T('staff_gate_nothing_done')}</p><p>${T('staff_gate_not_saved')}</p>`);
    const get = await html(gateResponse(R403, ctx()));
    expect(get).toContain(`<p>${T('staff_gate_nothing_done')}</p>`);
    expect(get).not.toContain(T('staff_gate_not_saved'));
  });

  it('a failed sign-in check is an honest 503, never "you are not signed in"', async () => {
    const r = gateResponse(R403, ctx({ lookupFailed: true, method: 'POST' }));
    expect(r.status).toBe(503);
    expect(r.headers.get('retry-after')).toBeTruthy();
    const out = await html(r);
    expect(out).toContain('could not check your sign-in');
    expect(out).toMatch(/Sorry/);
    // L395 (gate EXP-1): what the worker's pass-through relies on: the page's first link is the help route
    expect(out.match(/<a [^>]*href="([^"]+)"/)?.[1]).toBe('/help');
    expect(out, 'the one next step is the same page again, never away from his queue').toContain('<a class="go" href="">Try again</a>');
    expect(out).not.toContain('Back to the start');
    expect(out).toContain(`<p>${T('staff_gate_nothing_done')}</p><p>${T('staff_gate_not_saved')}</p>`);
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

  it('a failed sign-in check answers page data and enhanced actions with an honest 503 in SvelteKit\'s shapes', async () => {
    const d = gateResponse(R403, ctx({ lookupFailed: true, isDataRequest: true }));
    expect([d.status, d.headers.get('content-type'), d.headers.get('retry-after')]).toEqual([503, 'application/json', '30']);
    expect((await d.json()).message).toBe(`${T('staff_gate_check_failed')} ${T('staff_gate_nothing_done')}`);
    const a = gateResponse(R403, ctx({ lookupFailed: true, isAction: true, method: 'POST' }));
    expect([a.status, a.headers.get('retry-after')]).toEqual([503, '30']);
    expect(await a.json()).toEqual({ type: 'error', error: { message: [T('staff_gate_check_failed'), T('staff_gate_nothing_done'), T('staff_gate_not_saved')].join(' ') } });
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
* Session A's constraints for /expert (confirmed by Session A via the supervisor, 29 Nov: no clash) are kept: a pending expert's GET still goes to the E3 wall, his POSTs are 403,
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

describe('the refusal page: wording from the i18n files, the look from the tokens (L377/L378)', () => {
  const ctx = { method: 'GET', isDataRequest: false, isAction: false, signedIn: true, lookupFailed: false };
  type Tbl = Parameters<typeof gateResponse>[2];
  const page = (area: string, c: Partial<typeof ctx> & { expertStatus?: string } = {}, table?: Tbl) => gateResponse({ status: 403, area } as never, { ...ctx, ...c }, table).text();
  const text = (out: string) => out.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, '\n').split('\n').map((x) => x.trim()).filter(Boolean);
  const helpLines = LOCALES.map((l) => STRINGS[l.id]?.need?.display).filter(Boolean) as string[];

  it('every word on the page comes from the i18n tables; none is typed into the code; each staff string is marked NEEDS-SOURCE', async () => {
    expect(STAFF_KEYS.length).toBeGreaterThan(8);
    for (const k of STAFF_KEYS) {
      expect(STAFF_STRINGS.EN[k]?.value, k).toBeTruthy();
      expect(STAFF_STRINGS.EN[k].source, `${k}: the build's own wording waits for the operator`).toContain('NEEDS-SOURCE');
    }
    const cfg = JSON.parse(fs.readFileSync('config/i18n/staff.v0.json', 'utf8'));
    expect(cfg.note).toContain('⟦NEEDS-SOURCE');
    expect(Object.keys(cfg.keys).sort()).toEqual([...STAFF_KEYS].sort());
    const names: string[] = LOCALES.map((l) => l.id as string).filter((id) => id !== 'EN');
    const missingLine = (w: string) => w.startsWith(T('staff_gate_languages_missing') + ' ') && w.slice(T('staff_gate_languages_missing').length + 1).split(', ').every((n) => names.includes(n));
    const table = new Set([...STAFF_KEYS.map((k) => T(k)), ...helpLines, UNREVIEWED_FOOTNOTE]);
    for (const area of Object.keys(ROLES)) for (const c of [{}, { signedIn: false }, { method: 'POST' }, { lookupFailed: true }, { expertStatus: 'pending' }]) {
      for (const w of text(await page(area, c))) expect(table.has(w) || missingLine(w), `"${w}" is in the i18n tables`).toBe(true);
    }
    expect(await page('expert')).toContain(`<h1>${T('staff_gate_title_expert')}</h1>`);
    const src = fs.readFileSync('src/lib/server/staff-gate.ts', 'utf8');
    for (const k of STAFF_KEYS) expect(src.includes(T(k)), `${k} is not retyped in the code`).toBe(false);
  });

  it('the staff strings never reach the phone: they are not in the table the app imports', () => {
    for (const k of STAFF_KEYS) expect(STRINGS.EN[k], k).toBeUndefined();
    const client = fs.readFileSync('src/lib/generated/i18n.ts', 'utf8');
    expect(client).not.toContain('staff_gate_');
    for (const f of ['src/lib/mockup-runtime/wire.js', 'src/lib/MockupApp.svelte']) if (fs.existsSync(f)) expect(fs.readFileSync(f, 'utf8')).not.toContain('staff-i18n');
  });

  it('the help link comes first: in English, then in every language that has the design\'s help line (marked)', async () => {
    const out = await page('review');
    const links = [...out.matchAll(/<a class="go" href="\/help" lang="([a-z]+)">([^<]*)</g)].map((m) => [m[1], m[2]]);
    expect(links[0]).toEqual(['en', STRINGS.EN.need.value]);
    for (const l of LOCALES.filter((x) => x.id !== 'EN' && STRINGS[x.id]?.need)) expect(links, l.id).toContainEqual([l.bcp47, STRINGS[l.id].need.display]);
    expect(links.length).toBe(1 + LOCALES.filter((x) => x.id !== 'EN' && STRINGS[x.id]?.need).length);
    expect((out.match(/<a\b[^>]*href="([^"]*)"/) ?? [])[1]).toBe('/help');
    if (links.length > 1) expect(out).toContain(UNREVIEWED_FOOTNOTE);
  });

  it('"not verified yet" only for an expert still waiting, and only where a verified expert may go', async () => {
    for (const area of ['expert', 'review']) expect(await page(area, { method: 'POST', expertStatus: 'pending' }), area).toContain(T('staff_gate_why_pending'));
    for (const area of ['admin', 'verify', 'moderate']) {
      const out = await page(area, { expertStatus: 'pending' });
      expect(out, area).not.toContain(T('staff_gate_why_pending'));
      expect(out, area).toContain(T('staff_gate_why_signed_in'));
    }
    const declined = await page('expert', { method: 'POST', expertStatus: 'declined' });
    expect(declined).not.toContain(T('staff_gate_why_pending'));
    expect(declined).toContain(T('staff_gate_why_signed_in'));
    const data = await gateResponse({ status: 403, area: 'admin' } as never, { ...ctx, isDataRequest: true, expertStatus: 'pending' }).json();
    expect(data.message).not.toContain(T('staff_gate_why_pending'));
  });

  it('today no language has this page\'s own strings: one English block, and the languages missing are named', async () => {
    const out = await page('expert');
    expect(out.match(/<section /g)).toHaveLength(1);
    expect(out).toContain('<section lang="en">');
    const missing = LOCALES.map((l) => l.id).filter((id) => id !== 'EN');
    expect(out).toContain(`${T('staff_gate_languages_missing')} ${missing.join(', ')}`);
  });

  // a made-up table (TEST words, never shipped): what the page does the day a translator supplies strings
  const supplied = (review: string, v: string) => ({ value: v, display: review === 'REVIEWED' ? v : v + '*', review });
  type Row = Record<string, { value: string; display: string; review: string } | undefined>;
  const base = (): Record<string, Row> => Object.fromEntries(LOCALES.map((l) => [l.id, { ...STAFF_STRINGS[l.id], need: STRINGS[l.id]?.need }]));
  const withLanguages = (full: string[], partial: string[], review = 'UNREVIEWED') => {
    const t = base();
    for (const id of full) for (const k of STAFF_KEYS) t[id][k] = supplied(review, `${id}:${k}`);
    for (const id of partial) t[id].staff_gate_title_expert = supplied(review, `${id}:title`);
    return t as unknown as Tbl;
  };

  it('a supplied language gets its own block, named and marked; a missing string in it is English in lang="en", and the block says it is incomplete', async () => {
    const out = await page('expert', {}, withLanguages(['isiZulu'], ['Afrikaans']));
    expect(out).toContain('<section lang="zu"><p class="note">isiZulu</p><h1>isiZulu:staff_gate_title_expert*</h1>');
    expect(out).toContain('isiZulu:staff_gate_why_signed_in*');
    expect(out).toContain(`<section lang="af"><p class="note">Afrikaans${INCOMPLETE_SUFFIX}</p><h1>Afrikaans:title*</h1><p><span lang="en">${T('staff_gate_why_signed_in')}</span></p>`);
    expect(out).not.toContain('<section lang="tn"');
    expect(out).not.toContain('<section lang="xh"');
    expect(out).toContain(UNREVIEWED_FOOTNOTE);
    expect(out).toMatch(new RegExp(`${T('staff_gate_languages_missing')} [^<]*Setswana`));
  });

  it('when every language has every string and the help line, reviewed: five blocks, no mark, nothing named missing', async () => {
    const t = withLanguages(LOCALES.map((l) => l.id).filter((id) => id !== 'EN'), [], 'REVIEWED') as unknown as Record<string, Row>;
    for (const l of LOCALES) if (l.id !== 'EN') t[l.id].need = supplied('REVIEWED', `${l.id}:need`);
    const out = await page('expert', {}, t as unknown as Tbl);
    expect(out.match(/<section /g)).toHaveLength(5);
    expect(out).not.toContain(T('staff_gate_languages_missing'));
    expect(out).not.toContain(UNREVIEWED_FOOTNOTE);
    expect(out).not.toContain(INCOMPLETE_SUFFIX);
    expect(out).not.toContain('*');
  });

  it("the look is the website kit's generated block, unchanged, allowed by its hash; fonts from our own origin only", async () => {
    const r = gateResponse({ status: 403, area: 'moderate' } as never, ctx);
    const out = await r.text();
    expect(out).toContain(`<style>${LOOK_STATIC_CSS}</style>`);
    // a verbatim copy of Screens' fdc0927 until merge: any hand edit fails here (gate SF-3/CORR-8)
    expect(createHash('sha256').update(LOOK_STATIC_CSS).digest('hex')).toBe('b7d7303819cf139d92232f689a7bc96131bb4709eea145d307f8862f37520324');
    expect((out.match(/<style>/g) ?? []).length, 'one style block').toBe(1);
    const csp = r.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("style-src 'sha256-" + createHash('sha256').update(LOOK_STATIC_CSS).digest('base64') + "'");
    expect(csp).toContain(LOOK_STATIC_CSP_FONT_SRC);
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toMatch(/unsafe-inline|https?:/);
    for (const u of LOOK_STATIC_CSS.match(/url\("([^"]+)"\)/g) ?? []) expect(u, 'a font from our own origin').toMatch(/^url\("\/fonts\//);
    for (const f of [...LOOK_STATIC_CSS.matchAll(/url\("\/fonts\/([^"]+)"\)/g)].map((m) => m[1])) expect(fs.existsSync(`static/fonts/${f}`), f).toBe(true);
  });
});

describe('the context the hook gives the gate (L378)', () => {
  const H = (h: Record<string, string> = {}) => new Headers(h);
  const base = { method: 'GET', headers: H(), isDataRequest: false, session: null as S, lookupFailed: false, operationalConfigured: true };
  it('a failed session read, or no operational store, is "could not check", never "not signed in"', () => {
    expect(buildGateContext({ ...base, lookupFailed: true }).lookupFailed).toBe(true);
    expect(buildGateContext({ ...base, operationalConfigured: false }).lookupFailed).toBe(true);
    expect(buildGateContext(base).lookupFailed).toBe(false);
  });
  it('signedIn and the expert status come from the session; only an expert carries a status', () => {
    expect(buildGateContext(base)).toMatchObject({ signedIn: false, expertStatus: undefined });
    expect(buildGateContext({ ...base, session: sess('expert', { expertStatus: 'pending' }) })).toMatchObject({ signedIn: true, expertStatus: 'pending' });
    expect(buildGateContext({ ...base, session: sess('moderator', { expertStatus: 'pending' }) }).expertStatus).toBeUndefined();
  });
  it("an enhanced action is decided by SvelteKit's own rule (x-sveltekit-action, or Accept preferring JSON over HTML)", () => {
    const act = (method: string, h: Record<string, string>) => buildGateContext({ ...base, method, headers: H(h) }).isAction;
    expect(act('POST', { 'x-sveltekit-action': 'true' })).toBe(true);
    expect(act('GET', { accept: 'application/json' })).toBe(false);
    expect(act('POST', { accept: 'text/html' })).toBe(false);
    expect(act('POST', { accept: 'application/json' })).toBe(true);
    // the same answer as SvelteKit's own negotiate (is_action_json_request), case by case
    for (const accept of ['application/json, text/html', 'text/html, application/json', 'text/html;q=0.5, application/json', 'application/json;q=0.4, */*',
      '*/*', 'text/*, application/json;q=0.9', 'application/*', 'image/png', 'text/html;q=0, application/json;q=0', 'garbage'])
      expect(act('POST', { accept }), accept).toBe(kitNegotiate(accept, ['application/json', 'text/html']) === 'application/json');
    expect(act('POST', {}), 'no Accept: SvelteKit reads */*').toBe(kitNegotiate('*/*', ['application/json', 'text/html']) === 'application/json');
  });
});

describe('an audit event for every refused staff attempt (L377/L378)', () => {
  const g = (area: string) => ({ status: 403, area }) as never;
  const A = '00000000-0000-4000-8000-000000000001';
  it("a signed-in account refused: who (account id) and which route (the method and the build's own route pattern); nothing else", () => {
    expect(refusalEvent(g('admin'), sess('member'), 'POST', false, '/admin/decrypt')).toEqual({ actor: A, eventType: 'staff.area_refused', meta: { route: '/admin/decrypt', method: 'POST' } });
    expect(refusalEvent(g('admin'), sess('member'), 'GET', false, '/admin/chain')!.meta.route).toBe('/admin/chain');
  });
  it('a path no route answers is "/<area>/(unmatched)": the area is kept, his own text never reaches the log', () => {
    expect(refusalEvent(g('admin'), sess('member'), 'GET', false, null)!.meta).toEqual({ route: '/admin/(unmatched)', method: 'GET' });
    expect(refusalEvent(g('review'), sess('member'), 'GET', false, null)!.meta.route).toBe('/review/(unmatched)');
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
  it('no refusal is thrown away: the only bounds are the operator\'s (30 an account, 300 an address, an hour), past which each one is COUNTED', () => {
    const src = fs.readFileSync('src/lib/server/staff-gate.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Limiter|windowMs|firstInWindow/);
    expect(src.match(/new Map/g), 'three maps: the per-account tally, the per-address count and the carried counts').toHaveLength(3);
    expect(src).toMatch(/else t\.more\+\+;/);
  });
  it("the hook records the refusal in the gate branch with SvelteKit's route id and the built context, and never waits on the audit store", () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(src).toMatch(/void recordRefusal\(gate, event\.locals\.session, event\.request\.method, ctx\.lookupFailed, event\.route\.id, Date\.now\(\), source\)/);
    expect(src).toMatch(/gateResponse\(gate, ctx\)/);
    expect(src.indexOf('buildGateContext(')).toBeLessThan(src.indexOf('recordRefusal('));
    expect(src.indexOf('recordRefusal(')).toBeGreaterThan(src.indexOf('staffGate('));
    expect(src.indexOf('recordRefusal(')).toBeLessThan(src.indexOf('await resolve(event'));
  });
  it("the worker shows the gate's own answer as it is (its honest 503 included), never its own page in place of it", () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const pass = sw.indexOf("if (staff && res.headers.get('x-mcsa-gate')) return res;");
    expect(pass, 'the pass-through exists').toBeGreaterThan(-1);
    expect(pass, 'before a 5xx is treated as no answer').toBeLessThan(sw.indexOf('if (failedAnswer(res.status))'));
  });
});

/** L398: the recorder inserts itself; this harness captures its inserts and its queue appends (with their segment). */
type W = { actor: string; type: string; meta: Record<string, unknown>; via: 'insert' | 'main' | 'overflow' };
async function loadGate(opts: { insertFails?: boolean; room?: boolean; slow?: boolean; keepPath?: boolean } = {}) {
  vi.resetModules();
  // each load has its own queue path, so a count checkpoint from another test (L401) is never picked up
  if (!opts.keepPath) process.env.AUDIT_QUEUE_PATH = `${fs.mkdtempSync(`${os.tmpdir()}/mcsa-gate-`)}/audit-queue.jsonl`;
  const written: W[] = [];
  let active = 0, peak = 0;
  vi.doMock('../../src/lib/server/db', () => ({
    storeConfigured: () => true,
    getPool: () => ({ query: async (_sql: string, p: unknown[]) => {
      active++; peak = Math.max(peak, active);
      try {
        if (opts.slow) await new Promise((r) => setTimeout(r, 2));
        if (opts.insertFails) throw new Error('store down');
        written.push({ actor: String(p[0]), type: String(p[1]), meta: JSON.parse(String(p[2])), via: 'insert' });
        return { rows: [] };
      } finally { active--; }
    } })
  }));
  vi.doMock('../../src/lib/server/audit-queue', () => ({ enqueueAuditEvent: (actor: string, type: string, meta: Record<string, unknown>, _at: Date, segment: 'main' | 'overflow' = 'main') => {
    if (segment === 'overflow' && opts.room === false) return false; // no room at all: the disk's reserve is gone too
    written.push({ actor, type, meta, via: segment }); return true;
  } }));
  const g = await import('../../src/lib/server/staff-gate');
  return { g, written, peak: () => peak };
}
function unmockGate() { vi.doUnmock('../../src/lib/server/db'); vi.doUnmock('../../src/lib/server/audit-queue'); vi.resetModules(); }

describe('refusals never crowd the crisis path off the audit pool (L380 gate CORR-1, L398)', () => {
  afterEach(unmockGate);
  it('one refusal insert at a time; past the backlog, refusals go to the OVERFLOW segment; none is dropped', async () => {
    const { g, written, peak } = await loadGate({ slow: true });
    // one account per call, so the per-account cap (L395) never applies here: this test is about the backlog alone
    const calls = Array.from({ length: g.REFUSAL_BACKLOG + 50 }, (_, i) => g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: `acct-${i}` }), 'GET', false, '/admin'));
    expect((await Promise.all(calls)).every(Boolean)).toBe(true);
    expect(peak(), 'never more than one refusal insert at a time').toBe(1);
    expect(written).toHaveLength(g.REFUSAL_BACKLOG + 50);
    expect(written.filter((w) => w.via === 'overflow').length).toBeGreaterThanOrEqual(50);
    expect(written.filter((w) => w.via === 'main'), 'never the main queue, which carries crisis events').toEqual([]);
  });
  it('a refusal whose INSERT fails goes to overflow, never main (L398 gate: it sat in front of crisis events)', async () => {
    const { g, written } = await loadGate({ insertFails: true });
    await g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: 'a' }), 'GET', false, '/admin');
    expect(written.map((w) => [w.type, w.via])).toEqual([['staff.area_refused', 'overflow']]);
  });
  it('no room anywhere (store down, disk at its reserve): COUNTED in his own hour and CARRIED, never the crisis queue; it survives a crash (L401)', async () => {
    const H = Date.UTC(2026, 10, 30, 9);
    const first = await loadGate({ insertFails: true, room: false });
    for (let i = 0; i < 3; i++) await first.g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: 'a' }), 'GET', false, '/admin', H + i);
    await first.g.flushRefusalTallies(H + 3600e3); // tries to write the count: still no room, so it is carried and checkpointed
    expect(first.written, 'nothing anywhere, least of all main').toEqual([]);
    first.g._crash();
    unmockGate();
    // the server comes back with the store up: the checkpointed count is written at the next flush, with its own hour
    const after = await loadGate({ keepPath: true });
    await after.g.flushRefusalTallies(H + 2 * 3600e3);
    expect(after.written).toEqual([{ actor: 'a', type: 'staff.area_refused_more', meta: { count: 3, from: new Date(H).toISOString(), to: new Date(H + 3600e3).toISOString() }, via: 'insert' }]);
  });
  it('a count entry whose insert fails goes to overflow with no byte budget (it is bounded), never main (L401 gate)', async () => {
    const { g, written } = await loadGate({ insertFails: true });
    const H = Date.UTC(2026, 10, 30, 9);
    for (let i = 0; i < 31; i++) await g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: 'a' }), 'GET', false, '/admin', H + i);
    await g.flushRefusalTallies(H + 3600e3);
    expect(written.filter((w) => w.via === 'main')).toEqual([]);
    expect(written.filter((w) => w.type === 'staff.area_refused_more').map((w) => w.via)).toEqual(['overflow']);
  });
});

describe('refusals are capped per account per hour, and the rest are COUNTED (L395, operator 30 Nov: "Cap per account")', () => {
  const load = () => loadGate();
  afterEach(unmockGate);
  const H = Date.UTC(2026, 10, 30, 9); // 09:00 UTC, the start of an hour
  const refuse = (g: typeof import('../../src/lib/server/staff-gate'), id: string, at: number) =>
    g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: id }), 'GET', false, '/admin', at);

  it('the first 30 in an hour are written one by one; the next 70 are counted, and ONE entry for that hour says 70', async () => {
    const { g, written } = await load();
    expect(g.REFUSAL_CAP_PER_HOUR).toBe(30);
    for (let i = 0; i < 100; i++) expect(await refuse(g, 'a', H + i * 1000)).toBe(true);
    expect(written.filter((w) => w.type === 'staff.area_refused')).toHaveLength(30);
    expect(written.filter((w) => w.type === 'staff.area_refused_more'), 'nothing summarised before the hour ends').toHaveLength(0);
    await g.flushRefusalTallies(H + 3600e3 - 1);
    expect(written.filter((w) => w.type === 'staff.area_refused_more'), 'the hour has not ended yet').toHaveLength(0);
    await g.flushRefusalTallies(H + 3600e3);
    const more = written.filter((w) => w.type === 'staff.area_refused_more');
    expect(more).toHaveLength(1);
    expect(more[0]).toEqual({ actor: 'a', type: 'staff.area_refused_more', meta: { count: 70, from: new Date(H).toISOString(), to: new Date(H + 3600e3).toISOString() }, via: 'insert' });
    await g.flushRefusalTallies(H + 7200e3);
    expect(written.filter((w) => w.type === 'staff.area_refused_more'), 'written once, never twice').toHaveLength(1);
  });

  it('exactly 30 leaves no summary (nothing more to count)', async () => {
    const { g, written } = await load();
    for (let i = 0; i < 30; i++) await refuse(g, 'a', H + i);
    await g.flushRefusalTallies(H + 3600e3);
    expect(written.map((w) => w.type)).toEqual(Array(30).fill('staff.area_refused'));
  });

  it('a new hour starts a new 30, and the last hour\'s count is written as soon as he is refused again', async () => {
    const { g, written } = await load();
    for (let i = 0; i < 35; i++) await refuse(g, 'a', H + i);
    await refuse(g, 'a', H + 3600e3 + 5);
    expect(written.at(-2)).toMatchObject({ type: 'staff.area_refused_more', meta: { count: 5 } });
    expect(written.at(-1)).toMatchObject({ type: 'staff.area_refused' });
    expect(written.filter((w) => w.type === 'staff.area_refused')).toHaveLength(31);
  });

  it('each account has its own 30', async () => {
    const { g, written } = await load();
    for (let i = 0; i < 40; i++) { await refuse(g, 'a', H + i); await refuse(g, 'b', H + i); }
    expect(written.filter((w) => w.actor === 'a' && w.type === 'staff.area_refused')).toHaveLength(30);
    expect(written.filter((w) => w.actor === 'b' && w.type === 'staff.area_refused')).toHaveLength(30);
  });

  it('a full tally never forgets an account\'s current hour; past 10,000 accounts, NEW ones are counted together (L398, operator 30 Nov: "Count them together")', async () => {
    const { g, written } = await load();
    for (let i = 0; i < 30; i++) await refuse(g, 'first', H + i);
    for (let n = 1; n < g.REFUSAL_TALLY_MAX; n++) await refuse(g, `other-${n}`, H + 100);
    expect(g._refusalTallySize()).toBe(g.REFUSAL_TALLY_MAX);
    for (let i = 0; i < 5; i++) await refuse(g, 'first', H + 200 + i); // same hour: still capped, counted
    for (let i = 0; i < 4; i++) await refuse(g, `late-${i}`, H + 300); // tally full: counted together
    expect(g._refusalTallySize()).toBe(g.REFUSAL_TALLY_MAX);
    await g.flushRefusalTallies(H + 3600e3);
    const singles = (a: string) => written.filter((w) => w.actor === a && w.type === 'staff.area_refused').length;
    expect(singles('first'), 'never re-armed in the same hour').toBe(30);
    expect(written.filter((w) => w.actor === 'first' && w.type === 'staff.area_refused_more').map((w) => w.meta.count)).toEqual([5]);
    expect(written.filter((w) => w.actor.startsWith('late-'))).toEqual([]);
    expect(written.filter((w) => w.actor === g.SHARED_ACTOR).map((w) => w.meta)).toEqual([{ count: 4, from: new Date(H).toISOString(), to: new Date(H + 3600e3).toISOString(), shared: true }]);
  });
  it('a full tally makes room from ENDED hours first, writing their counts', async () => {
    const { g, written } = await load();
    for (let i = 0; i < 31; i++) await refuse(g, 'old', H + i);
    for (let n = 1; n < g.REFUSAL_TALLY_MAX; n++) await refuse(g, `o-${n}`, H + 50);
    await refuse(g, 'new', H + 3600e3 + 1); // next hour: the ended hour's entries make room
    expect(written.filter((w) => w.actor === 'old' && w.type === 'staff.area_refused_more').map((w) => w.meta.count)).toEqual([1]);
    expect(written.filter((w) => w.actor === 'new' && w.type === 'staff.area_refused')).toHaveLength(1);
  });
  it('at shutdown the CURRENT hour\'s counts are written too, and it waits for the writer (L398 gate F1)', async () => {
    const { g, written } = await load();
    const now = Date.now(); // the CURRENT hour: the minute timer would not write it
    for (let i = 0; i < 33; i++) await refuse(g, 'a', now);
    await g.flushRefusalTallies(now);
    expect(written.filter((w) => w.type === 'staff.area_refused_more'), 'the timer leaves the current hour').toEqual([]);
    await g.flushAllRefusals();
    expect(written.filter((w) => w.type === 'staff.area_refused_more').map((w) => w.meta.count)).toEqual([3]);
    expect(g._refusalTallySize()).toBe(0);
    const hooks = fs.readFileSync('src/hooks.server.ts', 'utf8');
    expect(hooks).toMatch(/\.on\('sveltekit:shutdown', \(\) => \{ void flushAllRefusals\(\)/);
  });
  it('per source address (L398, operator 30 Nov: "Add a per-IP bound", generous): past 300 singles an hour from one address, the rest are COUNTED per account; the address is never written', async () => {
    const { g, written } = await load();
    expect(g.REFUSAL_CAP_PER_SOURCE).toBe(300);
    const ip = '198.51.100.7'; // documentation range (RFC 5737), synthetic
    // 20 throwaway accounts x 20 refusals each from ONE address: 400 refusals, each account under its own 30
    for (let a = 0; a < 20; a++) for (let i = 0; i < 20; i++) await g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: `t-${a}` }), 'GET', false, '/admin', H + a * 100 + i, ip);
    expect(written.filter((w) => w.type === 'staff.area_refused')).toHaveLength(300);
    await g.flushRefusalTallies(H + 3600e3);
    const counted = written.filter((w) => w.type === 'staff.area_refused_more').reduce((n, w) => n + Number(w.meta.count), 0);
    expect(counted, 'none lost: 300 written + 100 counted').toBe(100);
    expect(JSON.stringify(written)).not.toContain(ip);
    // another address is not held back by the first
    await g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: 'other' }), 'GET', false, '/admin', H + 3000, '198.51.100.8');
    expect(written.filter((w) => w.actor === 'other' && w.type === 'staff.area_refused')).toHaveLength(1);
  });
  it('the hook flushes the counts on a timer, and the console watches the summary as a staff refusal', () => {
    const hooks = fs.readFileSync('src/hooks.server.ts', 'utf8');
    expect(hooks).toMatch(/setInterval\(\(\) => \{\s*flushRefusalTallies\(\)/);
    const watchCfg = JSON.parse(fs.readFileSync('config/security-watch.v0.json', 'utf8'));
    expect(watchCfg.kinds.staff_refused).toEqual(['staff.area_refused', 'staff.area_refused_more']);
  });
});

describe('the refusal page\'s look is pinned to the website theme it was copied from (L395, gate TR-9/TR-7/F4)', () => {
  it('every colour in look-static.ts is in fdc0927\'s docs/extracted/overrides/theme.website.json, the set pinned here exactly', () => {
    // provenance: `git show fdc0927:docs/extracted/overrides/theme.website.json` (sha256 03a62c28…4d19793b), the eight
    // colours the static look uses, read on 30 Nov. Until that branch merges (its token-diff rule 1b then covers this),
    // a changed colour fails here even if someone also updates the sha pin.
    const THEME_USED = ['#1b120c', '#2b1d14', '#4b3a2e', '#4f311f', '#85573a', '#f7f0e6', '#fffaf4', '#ffffff'];
    const found = [...new Set((LOOK_STATIC_CSS.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((h) => h.toLowerCase()))].sort();
    expect(found).toEqual(THEME_USED);
  });
  it('the worker never filters out a font the app\'s own styles load (only the refusal page\'s are left out)', () => {
    const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
    const filter = sw.match(/const shellAssets = \[\.\.\.build, \.\.\.files\.filter\(\(f\) => (.*)\)\];/);
    expect(filter, 'the shell asset filter is where the test expects it').not.toBeNull();
    const keep = new Function('f', `return ${filter![1]};`) as (f: string) => boolean;
    const appFonts = new Set<string>();
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(css|svelte)$/.test(e.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/url\(["']?(\/fonts\/[^"')]+)/g)) appFonts.add(m[1]); } };
    walk('src');
    for (const f of appFonts) expect(keep(f), `${f} is used by the app and must be precached`).toBe(true);
    for (const f of LOOK_STATIC_CSS.match(/\/fonts\/[^"')]+/g) ?? []) if (!appFonts.has(f)) expect(keep(f), `${f}: the refusal page's own font is not precached`).toBe(false);
  });
});

describe('the download route streams (L398 gate)', () => {
  it('GET /api/me/export answers with exportStream, never one JSON string of everything', () => {
    const src = fs.readFileSync('src/routes/api/me/export/+server.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(src).toMatch(/new Response\(await exportStream\(locals\.session\.accountId\)/);
    expect(src).not.toMatch(/exportData|JSON\.stringify/);
  });
});

describe('the per-address bound applies only with a real client address (L401 gate)', () => {
  it('the hook passes an address only when ADDRESS_HEADER is set; otherwise there is no address bound (never one site-wide bound)', () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8');
    expect(src).toMatch(/let source: string \| null = null;\s*if \(process\.env\.ADDRESS_HEADER\) \{ try \{ source = event\.getClientAddress\(\);/);
  });
  it('with no address, 11 accounts x 30 from one place are ALL written singly (the per-account cap alone)', async () => {
    const { g, written } = await loadGate();
    const H = Date.UTC(2026, 10, 30, 9);
    for (let a = 0; a < 11; a++) for (let i = 0; i < 30; i++) await g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: `n-${a}` }), 'GET', false, '/admin', H + i, null);
    expect(written.filter((w) => w.type === 'staff.area_refused')).toHaveLength(330);
    unmockGate();
  });
  it('a hashed address is forgotten when its hour has ended (lawyer register: "held for the hour")', async () => {
    const { g } = await loadGate();
    const H = Date.UTC(2026, 10, 30, 9);
    await g.recordRefusal({ status: 403, area: 'admin' }, sess('member', { accountId: 'x' }), 'GET', false, '/admin', H, '198.51.100.9');
    expect(g._refusalSourceCount()).toBe(1);
    await g.flushRefusalTallies(H + 3600e3);
    expect(g._refusalSourceCount()).toBe(0);
    unmockGate();
  });
});

describe('the address bound, its keying and its limits (L401 gate)', () => {
  it('IPv6 is counted by its /64 (a client controls the whole block); IPv4 by the address', async () => {
    const { g } = await loadGate();
    expect(g.sourceBlock('2001:db8:1:2:aaaa::1')).toBe(g.sourceBlock('2001:db8:1:2:ffff:ffff:ffff:ffff'));
    expect(g.sourceBlock('2001:db8:1:2::1')).not.toBe(g.sourceBlock('2001:db8:1:3::1'));
    expect(g.sourceBlock('198.51.100.7')).toBe('198.51.100.7');
    expect(g.sourceBlock('::ffff:198.51.100.7')).toBe('198.51.100.7');
    unmockGate();
  });
  it('the numbers are config marked PROPOSAL, and the code reads them from there', async () => {
    const cfg = JSON.parse(fs.readFileSync('config/staff-refusals.v0.json', 'utf8'));
    expect(cfg._status).toMatch(/^PROPOSAL/);
    const { g } = await loadGate();
    expect([g.REFUSAL_CAP_PER_HOUR, g.REFUSAL_CAP_PER_SOURCE, g.REFUSAL_TALLY_MAX, g.REFUSAL_SOURCE_MAX]).toEqual([cfg.capPerAccountPerHour, cfg.capPerSourcePerHour, cfg.tallyMaxAccounts, cfg.sourceMaxAddresses]);
    unmockGate();
  });
  it('the address is never held in a form that can be read back: keyed (HMAC), never a plain hash', () => {
    const src = fs.readFileSync('src/lib/server/staff-gate.ts', 'utf8');
    expect(src).toMatch(/createHmac\('sha256', SOURCE_KEY\)\.update\(sourceBlock\(source\)\)/);
    expect(src).not.toMatch(/createHash\('sha256'\)\.update\(source\)/);
  });
});
