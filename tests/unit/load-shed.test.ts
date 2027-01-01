import { describe, it, expect } from 'vitest';
import cfg from '../../config/load-shed.v0.json';
// @ts-expect-error plain JS module
import { decide, loadShedConfig, NEVER_SHED } from '../../src/lib/server/load-shed.js';

/**
 * AD2 — the shedding ORDER is fixed and the man's path is never shed. These are the properties the
 * load test cannot prove on its own (CI hardware may never reach the thresholds); the load test
 * reports what it measured, this proves what the decision does at any lag.
 */
const HELP_PATHS = ['/help', '/help/', '/help-card.html', '/api/crisis/tickets', '/api/health', '/api/telemetry/net', '/service-worker.js', '/manifest.webmanifest'];
const c = loadShedConfig(cfg);

describe('load shedding (AD2)', () => {
  it('the shipped config is valid and its order is decorative → feed_reactions → everything_else', () => {
    expect(c.tiers.map((t: { name: string }) => t.name)).toEqual(['decorative', 'feed_reactions', 'everything_else']);
  });

  it('the man\'s path is never shed, at any lag, by any method', () => {
    for (const p of HELP_PATHS) for (const lag of [0, 200, 1000, 60_000, Number.MAX_SAFE_INTEGER]) for (const m of ['GET', 'POST'])
      expect(decide(p, m, lag, c), `${m} ${p} at ${lag} ms`).toBeNull();
  });

  it('sheds in the fixed order as lag rises, and nothing below the first threshold', () => {
    expect(decide('/avatars/a1.png', 'GET', 100, c)).toBeNull();
    expect(decide('/api/feed', 'GET', 100, c)).toBeNull();
    expect(decide('/', 'GET', 100, c)).toBeNull();
    // decorative only
    expect(decide('/avatars/a1.png', 'GET', 200, c)).toBe('decorative');
    expect(decide('/api/feed', 'GET', 200, c)).toBeNull();
    expect(decide('/', 'GET', 200, c)).toBeNull();
    // + feed and reactions
    expect(decide('/api/feed', 'GET', 500, c)).toBe('feed_reactions');
    expect(decide('/api/posts/abc/react', 'POST', 500, c)).toBe('feed_reactions');
    expect(decide('/api/rooms/father/posts', 'GET', 500, c)).toBe('feed_reactions');
    expect(decide('/', 'GET', 500, c)).toBeNull();
    expect(decide('/api/saved', 'POST', 500, c)).toBeNull();
    // + everything else — still never help
    expect(decide('/', 'GET', 1500, c)).toBe('everything_else');
    expect(decide('/api/saved', 'POST', 1500, c)).toBe('everything_else');
    expect(decide('/avatars/a1.png', 'GET', 1500, c)).toBe('decorative');
    for (const p of HELP_PATHS) expect(decide(p, 'GET', 1500, c)).toBeNull();
  });

  it('monotone: whenever a tier sheds, every lower tier sheds too', () => {
    const probes = { decorative: '/avatars/a2.png', feed_reactions: '/api/feed', everything_else: '/' };
    for (let lag = 0; lag <= 3000; lag += 50) {
      const shed = c.tiers.map((t: { name: keyof typeof probes }) => decide(probes[t.name], 'GET', lag, c) !== null);
      for (let i = 1; i < shed.length; i++) if (shed[i]) expect(shed[i - 1], `lag ${lag}: tier ${i} shed but tier ${i - 1} did not`).toBe(true);
    }
  });

  // L137 (worklist #25, A2-P1-04b): the expert's claim view and the man's own session check are never shed. Under
  // strain an expert must still reach the queue to claim a help request, and the phone's "is he signed in?" check
  // (GET /api/me) decides whether his "I'm not safe" raises a ticket at all (L67).
  it('the expert view and GET /api/me are never shed, at any lag', () => {
    for (const lag of [0, 1000, 60_000, Number.MAX_SAFE_INTEGER]) {
      for (const p of ['/expert', '/expert/', '/expert/anything']) for (const m of ['GET', 'POST']) expect(decide(p, m, lag, c), `${m} ${p} at ${lag} ms`).toBeNull();
      expect(decide('/api/me', 'GET', lag, c), `GET /api/me at ${lag} ms`).toBeNull();
    }
  });
  it('only GET /api/me is exempt: its export and other writes still shed, and so do look-alike paths', () => {
    const lag = Number.MAX_SAFE_INTEGER;
    expect(decide('/api/me/export', 'GET', lag, c)).toBe('everything_else');
    expect(decide('/api/me', 'POST', lag, c)).toBe('everything_else');
    expect(decide('/api/me', 'DELETE', lag, c)).toBe('everything_else');
    expect(decide('/api/meetings', 'GET', lag, c)).toBe('everything_else');
    expect(decide('/expertise', 'GET', lag, c)).toBe('everything_else');
    expect(decide('/api/experts', 'GET', lag, c)).toBe('everything_else');
  });

  // L818 (operator, 20 Dec: "Never shed posts", "Exempt sign-in routes"). A post can be the first sign that a man is in
  // danger (the word list flags it for a person), and nobody can take a request who can't sign in.
  it('sending a post or a check-in, and signing in, are never shed, at any lag', () => {
    for (const lag of [0, 500, 1500, Number.MAX_SAFE_INTEGER]) {
      for (const p of ['/api/posts', '/api/checkin']) expect(decide(p, 'POST', lag, c), `POST ${p} at ${lag} ms`).toBeNull();
      for (const p of ['/signin', '/signin/next', '/mfa', '/mfa/enrol', '/api/passkeys/signin/options', '/api/passkeys/signin/verify'])
        for (const m of ['GET', 'POST']) expect(decide(p, m, lag, c), `${m} ${p} at ${lag} ms`).toBeNull();
    }
  });
  // L832 (operator, AD2: "Never shed, under any load: ... the distress review queue"; 21 Dec: "Send to review queue")
  it('the distress review queue is never shed, at any lag; the moderator desk and look-alike paths are', () => {
    for (const lag of [0, 500, 1500, Number.MAX_SAFE_INTEGER]) for (const m of ['GET', 'POST']) for (const p of ['/review', '/review/__data.json']) expect(decide(p, m, lag, c), `${m} ${p} at ${lag} ms`).toBeNull();
    for (const p of ['/reviewers', '/moderate', '/admin']) expect(decide(p, 'GET', 1500, c), p).toBe('everything_else');
  });
  it('only that: reading or reacting to posts, other passkey work and look-alike paths still shed', () => {
    const lag = Number.MAX_SAFE_INTEGER;
    expect(decide('/api/posts/abc/react', 'POST', lag, c)).toBe('feed_reactions');
    for (const [p, m] of [['/api/posts', 'GET'], ['/api/checkin', 'GET'], ['/api/passkeys/register/options', 'POST'], ['/api/passkeys', 'GET'], ['/api/postscript', 'POST'], ['/signin-help', 'GET'], ['/mfax', 'GET']] as const)
      expect(decide(p, m, lag, c), `${m} ${p}`).toBe('everything_else');
  });

  // L998: AD2's own list, end to end ("the crisis ticket API, the help path, Tier-1 alert delivery to on-call experts, the
  // expert claim view and its claim action, the staff status strip, and the distress review queue"). One line for each step
  // between a man's tap and the person who answers him: a step added to that road belongs here.
  const ROAD: [string, string][] = [
    ['GET', '/help'], ['GET', '/help/numbers'], ['GET', '/help/someone-else'], ['GET', '/help/write'], // the numbers
    ['GET', '/api/me'], ['POST', '/api/consent'], ['POST', '/api/crisis/tickets'], ['POST', '/api/crisis/tickets/status'], // he asks; his yes to Crisis features may have to land first (L315)
    ['POST', '/api/posts'], ['POST', '/api/checkin'], // his words or his mood
    ['GET', '/care'], ['POST', '/care'], // he and the professional write to each other
    ['GET', '/signin'], ['POST', '/signin'], ['GET', '/signin/next'], ['POST', '/mfa'], ['POST', '/api/passkeys/signin/verify'], // staff sign in
    ['POST', '/api/alerts/receipt'], ['GET', '/expert/alerts'], ['POST', '/expert/alerts'], // the alert reached a phone
    ['GET', '/api/expert/oncall'], ['POST', '/api/expert/oncall'], ['GET', '/api/staff/summary'], // on call or not, and how many wait
    ['GET', '/expert'], ['POST', '/expert'], ['GET', '/expert/stream'], ['GET', '/expert/care/abc'], ['POST', '/expert/care/abc'], // claim, read, answer
    ['GET', '/review'], ['POST', '/review'] // the distress review queue
  ];
  it('no step between a man in distress and a person is ever shed, at any lag', () => {
    const shed = ROAD.flatMap(([m, p]) => [500, 1500, Number.MAX_SAFE_INTEGER].filter((lag) => decide(p, m, lag, c) !== null).map((lag) => `${m} ${p} at ${lag} ms`));
    expect(shed).toEqual([]);
  });
  it('and every step on that list is a real address in the app', async () => {
    const { existsSync } = await import('node:fs');
    const gone = ROAD.map(([, p]) => p.replace('/care/abc', '/care/[id]')).filter((p) => !['+page.svelte', '+server.ts', '+page.server.ts'].some((f) => existsSync(`src/routes${p}/${f}`)));
    expect(gone).toEqual([]);
  });
  it('only those: the rest of the same areas still shed', () => {
    const lag = Number.MAX_SAFE_INTEGER;
    for (const [m, p] of [['GET', '/api/consent'], ['GET', '/api/alerts/receipt'], ['POST', '/api/staff/summary'], ['GET', '/api/expert/bookings'], ['POST', '/api/expert/profile'], ['POST', '/api/consents'], ['GET', '/api/expert/oncalls'], ['GET', '/moderate']] as const)
      expect(decide(p, m, lag, c), `${m} ${p}`).toBe('everything_else');
  });

  it('a config that names the man\'s path, or breaks the order, is refused', () => {
    const bad = (mut: (x: any) => void) => { const x = JSON.parse(JSON.stringify(cfg)); mut(x); return () => loadShedConfig(x); };
    expect(bad((x) => x.tiers[0].prefixes.push('/help'))).toThrow(/man's path/);
    expect(bad((x) => x.tiers[1].prefixes.push('/api/crisis/'))).toThrow(/man's path/);
    expect(bad((x) => x.tiers[1].prefixes.push('/api'))).toThrow(/man's path/); // would cover /api/crisis
    expect(bad((x) => x.tiers[1].prefixes.push('/expert'))).toThrow(/man's path/); // L137
    expect(bad((x) => x.tiers[1].prefixes.push('/api/me'))).toThrow(/man's path/); // L137
    for (const p of ['/review', '/signin', '/mfa', '/api/posts', '/api/checkin', '/api/passkeys/signin']) expect(bad((x) => x.tiers[1].prefixes.push(p)), p).toThrow(/man's path/); // L818
    expect(bad((x) => x.tiers.reverse())).toThrow(/order is fixed/);
    expect(bad((x) => { x.tiers[1].aboveLagMs = 100; })).toThrow(/greater than/);
    expect(NEVER_SHED).toContain('/help');
    expect(NEVER_SHED).toContain('/api/crisis/');
  });
});
