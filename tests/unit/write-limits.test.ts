import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L806 (CLAUDE.md §4: "rate limiting on auth and write endpoints", and nothing may ever stand between a man and help).
 * Every handler that writes counts its calls, or is here with the reason it does not. A new route fails until one is true.
 */
const NO_LIMIT: Record<string, string> = {
  'POST /api/crisis/tickets': 'the help path: a help request is never refused',
  'POST /api/crisis/tickets/status': 'the help path: only says where his own request is, and saves nothing',
  'POST /api/checkin': 'a mood the config lists raises a help request, and one refused check-in would stop the queue on his phone with that one behind it',
  'POST /api/consent': 'his no is never refused; and a help request can wait on his phone behind a yes, so one refused yes, for anything, would hold it back',
  'POST /api/expert/oncall': 'the help path: going on call must always work. Verified professionals only, and every change is audited',
  'POST /api/staff/still-here': 'staff only: puts off their own idle sign-out, and writes one time at most every half minute (X-12)',
  'POST /api/auth/signout': 'he can always log out',
  'POST /api/rooms/leave': 'he can always leave; joining is limited',
  'POST /api/firesides/leave': 'he can always leave; joining is limited',
  'DELETE /api/crews/match': 'he can always stop waiting; asking is limited',
  'DELETE /api/crews/[id]/member': 'he can always leave; joining is limited',
  'POST /api/notifications': 'marks his own unread lines as read: the second call changes nothing and stores nothing',
  'POST /api/expert/bookings': 'answers one waiting booking of their own, once each',
  'POST /api/passkeys/register/verify': 'needs a fresh question from /options, which is limited, and uses it up'
};
/** The same for forms on pages. Staff and admin forms are listed by page: a named person, a second sign-in step, every act audited. */
const STAFF_PAGES = ['verify', 'review', 'moderate', 'moderate/handover', 'moderate/member/[report]', 'moderate/practice', 'expert', 'expert/care/[id]', 'expert/alerts', 'expert/sessions', 'expert/hours', 'expert/profile', 'admin/security', 'admin/goodbyes', 'admin/fund', 'admin/decrypt', 'admin/contact', 'admin/chain', 'admin/invites'];
const NO_LIMIT_FORMS: Record<string, string> = {
  'signin default': 'counted in auth.passphraseStep, by name',
  'recover regenerate': 'needs his passphrase, and those tries are counted (confirm.ts whyNotHim)',
  'settings/passphrase change': 'needs his passphrase, and those tries are counted (passphrase.ts, confirm.ts whyNotHim)',
  'settings/passphrase codes': 'needs his passphrase, and those tries are counted (confirm.ts whyNotHim)',
  'care send': 'his words to the professional helping him: the help path is never refused',
  'care close': 'he can always close his own thread',
  'goals stopShare': 'he can always take back what he shared; sharing is limited',
  'cosign takeBack': 'he can always take it back',
  'better-man/plans/cosign/sent cancel': 'he can always take it back',
  'grootman/[id] cosign': 'answers a goal another man shared with him, which is limited',
  'grootman/[id] tweak': 'answers a goal another man shared with him, which is limited',
  'grootman/[id]/cosign/[shareId] cosign': 'answers a goal another man shared with him, which is limited',
  'grootman/[id]/cosign/[shareId] tweak': 'answers a goal another man shared with him, which is limited',
  'showcase/kit default': 'a page of design samples: the form stores nothing'
};
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const LIMIT = /\b(limited|guardedAttempt|refuseUnlessHim|count|overLimit)\(/;

/** the form actions of a page, and whether each counts */
export function forms(src: string): Record<string, boolean> {
  const s = strip(src), at = s.indexOf('export const actions'), out: Record<string, boolean> = {};
  if (at < 0) return out;
  const helpers = s.slice(0, at).split(/^(?=(?:const|async function|function) )/m).map((b) => [/^(?:const|async function|function) (\w+)/.exec(b)?.[1], b] as const).filter(([n, b]) => n && LIMIT.test(b)).map(([n]) => n as string);
  for (const b of s.slice(at).split(/^(?=(?: {2}|\t)(?:async )?\w+\s*(?::|\())/m).slice(1))
    out[/^\s*(?:async )?(\w+)/.exec(b)![1]] = LIMIT.test(b) || helpers.some((h) => new RegExp(`\\b${h}\\(`).test(b));
  return out;
}

/** `POST /api/x` → true when its own body, or a helper in the same file that it calls, counts */
export function handlers(src: string): Record<string, boolean> {
  const s = strip(src), out: Record<string, boolean> = {};
  const blocks = s.split(/^(?=(?:export )?(?:const|async function|function) )/m);
  const helpers = blocks.map((b) => [/^(?:const|async function|function) (\w+)/.exec(b)?.[1], b] as const).filter(([n, b]) => n && LIMIT.test(b)).map(([n]) => n as string);
  for (const b of blocks) {
    const m = /^export (?:const|async function|function) (POST|PUT|PATCH|DELETE)\b/.exec(b);
    if (m) out[m[1]] = LIMIT.test(b) || helpers.some((h) => new RegExp(`\\b${h}\\(`).test(b));
  }
  return out;
}

describe('every write is counted, or says why not (L806)', () => {
  const found: string[] = [], bare: string[] = [];
  for (const f of fs.globSync('src/routes/**/+server.ts')) {
    const path = f.replaceAll('\\', '/').replace('src/routes', '').replace('/+server.ts', '');
    for (const [verb, counted] of Object.entries(handlers(fs.readFileSync(f, 'utf8')))) {
      found.push(`${verb} ${path}`);
      if (!counted) bare.push(`${verb} ${path}`);
    }
  }
  it('finds the handlers', () => {
    expect(found.length).toBeGreaterThan(60);
    expect(handlers(`export const POST = async () => { x(); };\nexport const PUT = async () => { if (await limited('k', 1, 1)) return; };`)).toEqual({ POST: false, PUT: true });
    expect(handlers(`// limited( in a comment\nexport const POST = async () => { /* limited( */ };`)).toEqual({ POST: false });
    expect(handlers(`const busy = () => limited('k', 1, 1);\nexport const POST = async () => { await busy(); };`)).toEqual({ POST: true });
  });
  it('none is unlimited without a reason, and no reason is left over', () => {
    expect(bare.filter((h) => !(h in NO_LIMIT)).sort()).toEqual([]);
    expect(Object.keys(NO_LIMIT).filter((h) => !bare.includes(h)).sort(), 'listed, but it is limited or gone').toEqual([]);
  });

  it('a form on a page is counted too, or says why not', () => {
    expect(forms(`export const actions = {\n  a: async () => { x(); },\n  b: async () => { await limited('k', 1, 1); }\n};`)).toEqual({ a: false, b: true });
    const open: string[] = [], pages = new Set<string>();
    let all = 0;
    for (const f of fs.globSync('src/routes/**/+page.server.ts')) {
      const src = fs.readFileSync(f, 'utf8'), page = f.replaceAll('\\', '/').replace('src/routes/', '').replace('/+page.server.ts', '');
      for (const [name, counted] of Object.entries(forms(src))) {
        all++; pages.add(page);
        if (counted) continue;
        if (STAFF_PAGES.includes(page)) expect(src, `${page} is listed as a staff page`).toMatch(/requireStaff\(|requireVerified|isStaff\(/);
        else open.push(`${page} ${name}`);
      }
    }
    expect(all).toBeGreaterThan(50);
    expect(open.filter((x) => !(x in NO_LIMIT_FORMS)).sort()).toEqual([]);
    expect(Object.keys(NO_LIMIT_FORMS).filter((x) => !open.includes(x)).sort(), 'listed, but it is limited or gone').toEqual([]);
    expect(STAFF_PAGES.filter((x) => !pages.has(x))).toEqual([]);
  });
});
