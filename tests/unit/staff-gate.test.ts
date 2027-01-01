import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L822 (operator, 26 Nov: "Yes, all staff areas"; 26 and 29 Nov: log refused attempts; 30 Nov: "Cap per account",
 * "Add a per-IP bound", "Count them together"). The gate in front of the five staff areas, and the record of who was
 * turned away. No database here: the gate must decide without one.
 */
vi.mock('../../src/lib/server/db', () => ({ storeConfigured: () => true, getPool: () => { throw new Error('the gate must not need a database to decide'); } }));
const { APPLICANTS, AREAS, OWN_CHECK, WIDER, areaOf, staffGate, refusalRecorder } = await import('../../src/lib/server/staff-gate');

type S = App.Locals['session'];
const person = (role: string, extra: object = {}): S => ({ id: 's', accountId: 'a-' + role, handle: 'x', role, expertStatus: 'none', mfaEnrolled: true, ...extra }) as S;
const verified = person('expert', { expertStatus: 'verified' }), pending = person('expert', { expertStatus: 'pending' });
const ask = (routeId: string | null, session: S, o: { method?: string; path?: string; data?: boolean; headers?: Record<string, string>; unknown?: boolean } = {}) =>
  staffGate({
    route: { id: routeId }, url: new URL('http://x' + (o.path ?? routeId)), isDataRequest: o.data === true,
    request: new Request('http://x/', { method: o.method ?? 'GET', headers: o.headers }),
    locals: { session, sessionUnknown: o.unknown }, getClientAddress: () => { throw new Error('no address'); }
  } as never);

describe('the gate in front of the staff areas', () => {
  it('lets in each area\'s own roles and nobody else, for reading and for sending', () => {
    const people: [string, S][] = [['nobody', null], ['member', person('member')], ['pending', pending], ['expert', verified], ['moderator', person('moderator')], ['admin', person('admin')]];
    for (const [area, roles] of Object.entries(AREAS)) for (const [name, s] of people) for (const method of ['GET', 'POST', 'HEAD']) {
      const r = ask(`/${area}/some/page`, s, { method });
      if ((roles as readonly string[]).includes(name)) expect(r, `${name} ${method} /${area}`).toBeNull();
      else expect(r?.status, `${name} ${method} /${area}`).toBe(403);
    }
  });

  it('an admin still reaches his own phone alerts under /expert, and nothing else there', () => {
    expect(ask('/expert/alerts', person('admin'))).toBeNull();
    expect(ask('/expert/alerts', verified)).toBeNull();
    expect(ask('/expert/alerts', person('moderator'))?.status).toBe(403);
    expect(ask('/expert', person('admin'))?.status).toBe(403);
  });

  it('a page nobody has written yet, and an oddly written address, are refused too', () => {
    for (const p of ['/admin/not-there', '/admin', '/%61dmin', '//admin//x', '/moderate/']) expect(ask(null, person('member'), { path: p })?.status, p).toBe(403);
    expect(areaOf('/(staff)/admin/x', '/admin/x')).toBe('admin');
  });

  it('the help pages, the crisis routes and every other path never pass through it', () => {
    for (const p of ['/', '/help', '/crisis', '/api/crisis/tickets', '/api/expert/status', '/care', '/mfa/enrol', '/signin', '/experts', '/administrator', '/%E0%A4%A']) {
      const untouched = new Proxy({ route: { id: p }, url: new URL('http://x' + p) }, { get: (t, k) => { if (k in t) return t[k as 'url']; throw new Error(`${p} read ${String(k)}`); } });
      expect(staffGate(untouched as never), p).toBeNull();
    }
  });

  it('a pending expert still reaches his own waiting page from /expert, and nothing else', async () => {
    expect(ask('/expert', pending)).toBeNull(); // the page sends him to the wall
    expect(ask('/expert', pending, { method: 'POST' })?.status).toBe(403);
    expect(ask('/expert/care/[id]', pending)?.status).toBe(403);
    const html = await ask('/expert/care/[id]', pending)!.text(); // refused, and the way on is his waiting page
    expect(html).toContain('<a class="go" href="/?screen=pro3">See where your verification stands</a>');
    expect(html).not.toContain('Back to the start');
    expect(await ask('/review', pending)!.text()).toContain('Back to the start');
    expect(ask('/review', pending)?.status).toBe(403);
  });

  it('a page listed for people still waiting to be verified lets them in, to read and to send; nobody else gets more', () => {
    APPLICANTS.push('/expert/agreement');
    try {
      for (const method of ['GET', 'POST']) {
        expect(ask('/expert/agreement', pending, { method })).toBeNull();
        expect(ask('/expert/agreement', person('member'), { method })?.status).toBe(403);
      }
      expect(ask('/expert/agreement/x', pending)?.status).toBe(403);
    } finally { APPLICANTS.pop(); }
  });

  it('a page listed as checking for itself is left to do so, for anyone, to read and to send; the pages around it are not', () => {
    OWN_CHECK.push('/admin/own');
    try {
      for (const method of ['GET', 'POST']) for (const s of [null, person('member'), pending]) expect(ask('/admin/own', s, { method })).toBeNull();
      expect(ask('/admin/own', null, { unknown: true })).toBeNull();
      expect(ask('/admin/own/more', person('member'))?.status).toBe(403);
      expect(ask(null, person('member'), { path: '/admin/own' })?.status).toBe(403);
    } finally { OWN_CHECK.pop(); }
  });

  it('when the sign-in check itself failed it says so, offers the same page again, and says what he sent was not saved', async () => {
    const r = ask('/expert', null, { method: 'POST', path: '/expert?/claim', unknown: true })!;
    expect(r.status).toBe(503);
    expect(r.headers.get('retry-after')).toBe('5');
    const html = await r.text();
    expect(html).toContain('We could not check your sign-in');
    expect(html).toContain('What you sent was not saved');
    expect(html).toContain('<a class="go" href="/expert">Try again</a>');
    expect(html).not.toMatch(/not signed in/);
    expect(await ask('/expert', null, { unknown: true })!.text()).not.toContain('What you sent');
  });

  it('the page: help link first, no script, only its own hashed style, nothing he typed put into it', async () => {
    const r = ask('/admin', person('member'), { path: '/admin/"><script>x</script>' })!;
    const html = await r.text(), csp = r.headers.get('content-security-policy')!;
    expect(html.indexOf('href="/help"')).toBeLessThan(html.indexOf('<h1>'));
    expect(html).toContain('This page is for admins only');
    expect(html).toContain('Not yet available in:');
    expect(html).not.toContain('<script');
    expect(csp).toMatch(/default-src 'none'; style-src 'sha256-[^']+'; font-src 'self'/);
    expect(csp).not.toContain('unsafe-inline');
    const again = await ask(null, null, { path: '/expert/%22%3E%3Cb%3E', unknown: true })!.text();
    expect(again).not.toContain('"><b>');
  });

  it('page data and an enhanced form get the shape the app expects', async () => {
    const data = ask('/moderate', person('member'), { data: true })!;
    expect(data.headers.get('content-type')).toBe('application/json');
    expect((await data.json()).message).toContain('for moderators only');
    const form = ask('/moderate', person('member'), { method: 'POST', headers: { 'x-sveltekit-action': 'true' } })!;
    expect(await form.json()).toMatchObject({ type: 'error', error: { message: expect.stringContaining('was not saved') } });
  });
});

describe('the list of areas and the pages themselves', () => {
  const ROUTES = path.join(process.cwd(), 'src/routes');
  const NOT_AREAS = ['api', 'mfa', 'signin']; // open to other people too; each route there checks for itself
  const all = (fs.readdirSync(ROUTES, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => /\+(page\.server|server|layout\.server)\.ts$/.test(f));
  const NAMED: Record<string, string[]> = { MODERATORS: ['moderator', 'admin'] }; // lib/server/reports.ts, checked below
  function rolesIn(src: string, expr: string): string[] | null {
    const quoted = [...expr.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    const name = /^\[?(?:\.\.\.)?([A-Z_]+)\b/.exec(expr)?.[1];
    if (!name) return quoted.length ? quoted : null;
    if (NAMED[name]) return NAMED[name];
    const def = new RegExp(`const ${name}\\b[^=]*= ([^;]+);`).exec(src)?.[1];
    return def ? rolesIn(src, def) : null;
  }

  it('every staff page sits in a gated area, and the gate turns away nobody its pages let in', () => {
    const wrong: string[] = [], seen: Record<string, Set<string>> = {}, wider = new Set<string>();
    const read = (f: string) => fs.readFileSync(path.join(ROUTES, f), 'utf8'), topOf = (f: string) => f.split('/').filter((p) => !/^\(.*\)$/.test(p))[0];
    // an area the gate does not know yet counts as one too, as soon as any page in it asks for a staff role
    const staffTops = new Set([...Object.keys(AREAS), ...all.filter((f) => /requireStaff\(/.test(read(f))).map(topOf)]);
    for (const f of all) {
      const src = read(f), top = topOf(f);
      const calls = [...src.matchAll(/(?:requireStaff|isStaff)\([\w.]+, (\[[^\]]*\]|\w+)/g)].map((m) => m[1]);
      if (NOT_AREAS.includes(top)) continue;
      const area = (AREAS as Record<string, readonly string[]>)[top], at = '/' + f.split('/').slice(0, -1).join('/');
      if (OWN_CHECK.includes(at)) continue;
      if (/requireApplicant\(/.test(src)) {
        if (staffTops.has(top) && !APPLICANTS.includes(at)) wrong.push(`src/routes/${f}: is for people still waiting to be verified, and the gate turns them away first. Add '${at}' to APPLICANTS in src/lib/server/staff-gate.ts.`);
        continue;
      }
      if (staffTops.has(top) && !calls.length && !f.endsWith('+layout.server.ts')) wrong.push(`src/routes/${f}: this test cannot see who the page lets in. If it is for staff, use requireStaff in the page itself. If it is meant for other people as well and checks for itself, add '${at}' to OWN_CHECK in src/lib/server/staff-gate.ts.`);
      for (const c of calls) {
        const roles = rolesIn(src, c);
        if (!roles) { wrong.push(`src/routes/${f}: this test cannot read the roles in "${c}". Write them as a list in the page, or add the name to NAMED in this test.`); continue; }
        if (!area) { wrong.push(`src/routes/${f}: /${top} is a staff page the gate does not know. Add to AREAS in src/lib/server/staff-gate.ts: ${top}: [${roles.map((r) => `'${r}'`).join(', ')}], and a title_${top} line in config/i18n/staff.v0.json.`); continue; }
        const page = '/' + f.split('/').slice(0, -1).join('/');
        if (WIDER[page]) { wider.add(page); if ([...WIDER[page]].sort().join() !== [...roles].sort().join()) wrong.push(`src/routes/${f}: lets in [${roles}], but WIDER in src/lib/server/staff-gate.ts says [${WIDER[page]}]. Make them the same.`); continue; }
        for (const r of roles) (seen[top] ??= new Set()).add(r);
        const out = roles.filter((r) => !area.includes(r));
        if (out.length) wrong.push(`src/routes/${f}: lets in ${out.join(' and ')}, but the gate turns them away first. For this page only, add to WIDER in src/lib/server/staff-gate.ts: '${page}': [${roles.map((r) => `'${r}'`).join(', ')}]. For the whole of /${top}, add the role to AREAS there.`);
      }
    }
    for (const [a, roles] of Object.entries(AREAS)) for (const r of roles) if (!seen[a]?.has(r)) wrong.push(`AREAS in src/lib/server/staff-gate.ts lets '${r}' into /${a}, but no page there does. Take it out.`);
    for (const p of [...APPLICANTS, ...OWN_CHECK]) if (!all.some((f) => '/' + f.split('/').slice(0, -1).join('/') === p)) wrong.push(`src/lib/server/staff-gate.ts lists ${p}, and there is no such page. Take it out.`);
    for (const p of Object.keys(WIDER)) if (!wider.has(p)) wrong.push(`WIDER in src/lib/server/staff-gate.ts names ${p}, and there is no such staff page. Take it out.`);
    expect([...new Set(wrong)], '\n' + [...new Set(wrong)].join('\n')).toEqual([]);
  });

  it('the one list this test takes on trust is still what it says', () => {
    expect(fs.readFileSync('src/lib/server/reports.ts', 'utf8')).toContain("MODERATORS: ReadonlySet<string> = new Set(['moderator', 'admin'])");
  });

  it('the hook asks the gate once, and still reads what was sent before it answers', () => {
    const hook = fs.readFileSync('src/hooks.server.ts', 'utf8');
    expect(hook.match(/staffGate\(/g)).toHaveLength(1);
    expect(hook).toContain('const refused = staffGate(event);');
    expect(hook).toMatch(/const response = refused \?\? await resolve\(event, /);
    expect(hook.indexOf('staffGate(event)')).toBeLessThan(hook.indexOf('bannedNow(event')); // a banned man's tries are written down too
  });
});

describe('the record of who was turned away', () => {
  const HOUR = 3600e3, T = 1000 * HOUR, meta = { route: '/admin', method: 'GET' };
  const caps = { capPerAccountPerHour: 3, capPerAddressPerHour: 5, capOverallPerHour: 8, maxHeldPerHour: 20 };
  type Row = { actor: string; type: string; meta: Record<string, unknown> };
  const make = (over: Partial<typeof caps> = {}) => {
    const rows: Row[] = []; const store = { down: false };
    const rec = refusalRecorder(async (actor, type, m) => { if (store.down) throw new Error('down'); rows.push({ actor, type, meta: m }); }, { ...caps, ...over });
    const total = () => rows.reduce((n, r) => n + (r.type === 'staff.area_refused' ? 1 : r.type === 'staff.area_refused_more' ? Number(r.meta.count) : 0), 0);
    return { rec, rows, store, total };
  };

  it('writes the first ones one by one, says at once that it has begun counting, and the count when the hour ends', async () => {
    const { rec, rows } = make();
    for (let i = 0; i < 7; i++) rec.note('m1', false, null, meta, T);
    await rec.idle();
    expect(rows.map((r) => r.type)).toEqual(['staff.area_refused', 'staff.area_refused', 'staff.area_refused', 'staff.refusals_counting']);
    await rec.flush(T + HOUR - 1); expect(rows).toHaveLength(4);
    await rec.flush(T + HOUR);
    expect(rows[4]).toEqual({ actor: 'm1', type: 'staff.area_refused_more', meta: { count: 4, from: new Date(T).toISOString(), to: new Date(T + HOUR).toISOString() } });
    rec.note('m1', false, null, meta, T + HOUR); await rec.idle();
    expect(rows[5].type).toBe('staff.area_refused'); // a new hour starts again
  });

  it('many accounts from one address, or from anywhere, reach a limit too, and none goes uncounted', async () => {
    const one = make({ capOverallPerHour: 1000 });
    for (let i = 0; i < 12; i++) one.rec.note('m' + i, false, '10.0.0.1', meta, T);
    await one.rec.idle(); expect(one.rows).toHaveLength(5);
    await one.rec.flush(T + HOUR); expect(one.total()).toBe(12);

    const any = make();
    for (let i = 0; i < 50; i++) any.rec.note('m' + i, false, null, meta, T);
    await any.rec.idle();
    expect(any.rows.filter((r) => r.type === 'staff.area_refused')).toHaveLength(8);
    expect(any.rows.filter((r) => r.type === 'staff.refusals_counting').map((r) => r.actor)).toEqual(['system:staff-refusals']);
    await any.rec.flush(T + HOUR);
    expect(any.rows.at(-1)).toMatchObject({ actor: 'system:staff-refusals', meta: { count: 42 } });
    expect(any.total()).toBe(50);
  });

  it('a flood by strangers cannot hide a member of staff: his own attempts are still written with his name', async () => {
    const { rec, rows } = make({ maxHeldPerHour: 4 });
    for (let i = 0; i < 50; i++) rec.note('m' + i, false, '10.0.0.1', meta, T);
    rec.note('the-moderator', true, '10.0.0.1', meta, T);
    await rec.idle();
    expect(rows.at(-1)).toMatchObject({ actor: 'the-moderator', type: 'staff.area_refused' });
  });

  it('with the log\'s store down nothing is lost and nothing piles up: it is counted, and written when the store is back', async () => {
    const { rec, store, rows, total } = make({ capPerAccountPerHour: 1000, capOverallPerHour: 1000 });
    store.down = true;
    for (let i = 0; i < 900; i++) rec.note('m1', false, null, meta, T);
    await rec.idle(); await rec.flush(T + HOUR); expect(rows).toEqual([]);
    store.down = false;
    await rec.flush(T + 3 * HOUR);
    expect(rows).toHaveLength(1); expect(total()).toBe(900);
  });

  it('the names it holds are limited however long the store is down', async () => {
    const { rec, store, total } = make({ capOverallPerHour: 1e6 });
    store.down = true;
    for (let h = 0; h < 6; h++) { for (let i = 0; i < 30; i++) rec.note(`m${h}-${i}`, false, null, meta, T + h * HOUR); await rec.idle(); }
    expect(rec.held()).toBeLessThanOrEqual(20 + 6);
    store.down = false; await rec.flush(T + 9 * HOUR); expect(total()).toBe(180);
  });

  it('a clean stop writes this hour\'s counts as well', async () => {
    const { rec, total } = make();
    for (let i = 0; i < 9; i++) rec.note('m1', false, null, meta, T);
    await rec.flush(T, true); expect(total()).toBe(9);
  });

  it('phones on one IPv6 network count as one address', async () => {
    const { rec, rows } = make({ capOverallPerHour: 1000 });
    for (let i = 0; i < 9; i++) rec.note('m' + i, false, `2001:db8:0:1::${i + 1}`, meta, T);
    await rec.idle(); expect(rows).toHaveLength(5);
  });
});
