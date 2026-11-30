import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L375 (full quality gate on L374, fidelity finding): once the hook refuses every non-admin, the e2e 403 checks get their
 * answer from the hook and can no longer show that each page's OWN requireStaff(['admin']) is still there. The hook
 * comment and the ledger say that second layer exists; this proves it. Every handler in every route under /admin
 * (route groups included): the page `load`, each form action, and each endpoint method (GET/POST/PUT/PATCH/DELETE),
 * must call requireStaff(locals, ['admin']…) before its first await. Source check, comments removed; the rule is
 * proven on fixtures first.
 */
import { strip, handlerStarts, unclassifiedExports } from '../shared/handler-shapes';
// L380 gate (CORR-7) / L395 (gate TR-11): every exported handler shape, read by the helper the e2e walk shares

function everyHandlerIsAdminFirst(src: string): boolean {
  const starts = handlerStarts(src);
  if (!starts.length) return false;
  return starts.every((start, i) => {
    const body = src.slice(start, starts[i + 1] ?? src.length);
    const role = body.search(/requireStaff\(locals, \['admin'\]\s*[,)]/);
    const firstAwait = body.search(/\bawait\b/);
    return role > -1 && (firstAwait === -1 || role < firstAwait);
  });
}

function adminServerFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/^\+(page\.server|server)\.ts$/.test(e.name)) continue;
      const url = '/' + path.relative('src/routes', dir).split(path.sep).filter((s) => s && !/^\(.*\)$/.test(s)).join('/');
      if (/^\/admin(\/|$)/.test(url)) out.push(p.split(path.sep).join('/'));
    }
  };
  walk('src/routes');
  return out.sort();
}

describe('every /admin handler checks the admin role first, behind the hook as well (L375)', () => {
  it('the rule: rejects an open load, a late check, a wider role, an open endpoint; accepts fully guarded files', () => {
    const page = "export const load = async ({ locals }) => {\n  requireStaff(locals, ['admin'], 'admin role');\n  return { m: await x() };\n};\nexport const actions = {\n  lock: async ({ locals }) => {\n    const me = requireStaff(locals, ['admin'], 'admin role');\n    await y(me);\n  },\n  async unlock({ locals }) {\n    requireStaff(locals, ['admin']);\n  }\n};";
    const endpoint = "export const POST: RequestHandler = async ({ locals }) => {\n  const me = requireStaff(locals, ['admin'], 'admin role');\n  return await z(me);\n};";
    expect(everyHandlerIsAdminFirst(page)).toBe(true);
    expect(everyHandlerIsAdminFirst(endpoint)).toBe(true);
    expect(everyHandlerIsAdminFirst("export const load = async () => ({ m: await x() });")).toBe(false);
    expect(everyHandlerIsAdminFirst("export const load = async ({ locals }) => {\n  const m = await x();\n  requireStaff(locals, ['admin']);\n  return { m };\n};")).toBe(false);
    expect(everyHandlerIsAdminFirst("export const load = async ({ locals }) => {\n  requireStaff(locals, ['admin', 'moderator']);\n};")).toBe(false);
    expect(everyHandlerIsAdminFirst("export const GET: RequestHandler = async () => new Response(await x());")).toBe(false);
    expect(everyHandlerIsAdminFirst(page.replace("  async unlock({ locals }) {\n    requireStaff(locals, ['admin']);", "  async unlock({ locals }) {\n    await y();"))).toBe(false);
  });

  it('holds for every /admin page server and endpoint in the app', () => {
    const files = adminServerFiles();
    expect(files, 'the walk finds the known admin files').toEqual(expect.arrayContaining(['src/routes/admin/chain/+page.server.ts', 'src/routes/admin/security/+page.server.ts', 'src/routes/admin/security/evidence/+server.ts']));
    for (const f of files) expect(everyHandlerIsAdminFirst(strip(fs.readFileSync(f, 'utf8'))), f).toBe(true);
  });
});

/**
 * L378 (gate TR-6): the same second layer for the four areas L377 added to the hook. Every handler in every route under
 * /verify, /expert, /moderate and /review must call requireStaff(locals, …) before its first await (the roles
 * themselves are checked against the gate's in tests/unit/staff-gate.test.ts). The pending-expert redirect on /expert
 * may come first: it is a throw, never an await.
 */
describe('every handler under the other staff areas checks the role itself (L378)', () => {
  const areaFiles = (area: string) => {
    const out: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { walk(p); continue; }
        if (!/^\+(page\.server|server)\.ts$/.test(e.name)) continue;
        const url = '/' + path.relative('src/routes', dir).split(path.sep).filter((s) => s && !/^\(.*\)$/.test(s)).join('/');
        if (new RegExp(`^/${area}(/|$)`).test(url)) out.push(p.split(path.sep).join('/'));
      }
    };
    walk('src/routes');
    return out.sort();
  };
  const roleFirst = (src: string) => {
    const starts = handlerStarts(src);
    if (!starts.length) return false;
    return starts.every((start, i) => {
      const body = src.slice(start, starts[i + 1] ?? src.length);
      const role = body.search(/requireStaff\(locals,/);
      const firstAwait = body.search(/\bawait\b/);
      return role > -1 && (firstAwait === -1 || role < firstAwait);
    });
  };
  it('the rule catches a handler that forgets, or checks after an await (fixtures)', () => {
    expect(roleFirst(strip("export const load = async ({ locals }) => {\n  const me = requireStaff(locals, STAFF, 'x');\n  await q();\n};"))).toBe(true);
    expect(roleFirst(strip("export const load = async ({ locals }) => {\n  await q();\n  requireStaff(locals, STAFF, 'x');\n};"))).toBe(false);
    expect(roleFirst(strip("export const actions = {\n  claim: async ({ locals }) => {\n    await q();\n  }\n};"))).toBe(false);
  });
  for (const area of ['verify', 'expert', 'moderate', 'review']) {
    it(`/${area}: every load, action and endpoint method`, () => {
      const files = areaFiles(area);
      expect(files.length, `/${area} has route files`).toBeGreaterThan(0);
      for (const f of files) expect(roleFirst(strip(fs.readFileSync(f, 'utf8'))), f).toBe(true);
    });
  }
  // L395 (gate TR-2): each new shape is placed AFTER a guarded, always-found handler, so "found nothing" cannot pass as
  // "found it unguarded"; and each shape guarded is accepted, so both directions are pinned
  const SHAPES: [string, string][] = [
    ['non-async export function GET', "export function GET({ locals }) {\n  BODY\n}"],
    ['fallback', "export const fallback = async ({ locals }) => {\n  BODY\n};"],
    ['HEAD', "export const HEAD = async ({ locals }) => {\n  BODY\n};"],
    ['OPTIONS', "export async function OPTIONS({ locals }) {\n  BODY\n}"],
    ['non-async arrow action', "export const actions = {\n  claim: ({ locals }) => {\n    BODY\n  }\n};"],
    ['non-async method action', "export const actions = {\n  claim({ locals }) {\n    BODY\n  }\n};"]
  ];
  const FIRST = "export const load = async ({ locals }) => {\n  requireStaff(locals, STAFF, 'x');\n  await q();\n};\n";
  for (const [name, shape] of SHAPES) {
    it(`the handler rule finds a ${name}: unguarded is refused, guarded is accepted (L395 gate TR-2)`, () => {
      expect(roleFirst(strip(FIRST + shape.replace('BODY', 'await q();'))), 'unguarded').toBe(false);
      expect(roleFirst(strip(FIRST + shape.replace('BODY', "requireStaff(locals, STAFF, 'x');\n  await q();"))), 'guarded').toBe(true);
    });
  }
  it('no staff route file holds an export the shared reading cannot classify (L395 gate TR-11)', () => {
    for (const area of ['admin', 'verify', 'expert', 'moderate', 'review'])
      for (const f of areaFiles(area)) expect(unclassifiedExports(fs.readFileSync(f, 'utf8')), f).toEqual([]);
    expect(unclassifiedExports('export const helper = 1;')).toEqual(['helper']);
  });
});
