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
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const HANDLER = /export const load\b|export async function load\b|export (?:const|async function) (?:GET|POST|PUT|PATCH|DELETE)\b|^\s+\w+: async\s*\(|^\s+async \w+\s*\(/gm;

function everyHandlerIsAdminFirst(src: string): boolean {
  const starts = [...src.matchAll(HANDLER)].map((m) => m.index ?? 0);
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
