import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L806 (CLAUDE.md §4: "rate limiting on auth and write endpoints", and nothing may ever stand between a man and help).
 * Every handler that writes counts its calls, or is here with the reason it does not. A new route fails until one is true.
 */
const NO_LIMIT: Record<string, string> = {
  'POST /api/crisis/tickets': 'the help path: a help request is never refused',
  'POST /api/expert/oncall': 'the help path: going on call must always work. Verified professionals only, and every change is audited',
  'POST /api/auth/signout': 'he can always log out',
  'POST /api/rooms/leave': 'he can always leave; joining is limited',
  'POST /api/firesides/leave': 'he can always leave; joining is limited',
  'DELETE /api/crews/match': 'he can always stop waiting; asking is limited',
  'DELETE /api/crews/[id]/member': 'he can always leave; joining is limited',
  'POST /api/notifications': 'marks his own unread lines as read: the second call changes nothing and stores nothing',
  'POST /api/expert/bookings': 'answers one waiting booking of their own, once each',
  'POST /api/passkeys/register/verify': 'needs a fresh question from /options, which is limited, and uses it up'
};
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const LIMIT = /\b(limited|guardedAttempt|refuseUnlessHim|count|overLimit)\(/;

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
    // a no to consent is never counted
    expect(fs.readFileSync('src/routes/api/consent/+server.ts', 'utf8')).toMatch(/if \(granted && await limited\(/);
    expect(Object.keys(NO_LIMIT).filter((h) => !bare.includes(h)).sort(), 'listed, but it is limited or gone').toEqual([]);
  });
});
