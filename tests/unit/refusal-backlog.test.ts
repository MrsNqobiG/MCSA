import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * L398 (operator 30 Nov: "Crisis only pages"). The audit queue has two segments: main (every failed audit write, crisis
 * events included) and overflow (refused staff-page requests by any signed-in account, and their counts). Only main can page the on-call
 * (audit_queue_stalled, net-health); an old refusal backlog, or refusals counted because the overflow had no room, is
 * reviewed (refusal_backlog, investigative). Any LOST event still pages, whatever its segment. Counts only.
 */
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('the detector must not read the database'); return { rows: [] }; };
const aq = (x: Record<string, number>, failOpen: Record<string, number> = {}) => ({ ticketEndpoint: { requests: 0, errors: 0 }, failOpen, auditQueue: { buffered: 0, replayed: 0, lost: 0, overflow: 0, folded: 0, overflowLost: 0, depth: 0, oldestAgeSeconds: 0, overflowDepth: 0, overflowOldestAgeSeconds: 0, ...x } });
const run = (only: string, m: unknown) => runDetectors({ q, now: new Date(), cfg, only: [only], metrics: m });

describe('a refusal backlog never pages; a crisis-side backlog does (L398)', () => {
  it('an old refusal backlog: no page, one review alert with counts only', async () => {
    const m = aq({ overflowDepth: 5000, overflowOldestAgeSeconds: 900 });
    expect(await run('audit_queue_stalled', m)).toEqual([]);
    const r = await run('refusal_backlog', m);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ detector: 'refusal_backlog', class: 'investigative', severity: 'review', summary: { queuedRefusals: 5000, oldestAgeSeconds: 900, countedNotQueued: 0 } });
  });
  it('refusals counted because the overflow had no room: reviewed', async () => {
    expect(await run('refusal_backlog', aq({ folded: 12 }))).toHaveLength(1);
  });
  it('an old MAIN backlog pages, and a lost event pages whatever its segment', async () => {
    expect(await run('audit_queue_stalled', aq({ depth: 1, oldestAgeSeconds: 900 }))).toHaveLength(1);
    expect(await run('audit_queue_stalled', aq({ lost: 1 }))).toHaveLength(1);
    expect(await run('refusal_backlog', aq({ depth: 1, oldestAgeSeconds: 900 }))).toEqual([]);
  });
  it('a young refusal backlog is quiet', async () => {
    expect(await run('refusal_backlog', aq({ overflowDepth: 3, overflowOldestAgeSeconds: 10 }))).toEqual([]);
  });
  it('L401: a damaged refusal line or a refused try that could not be written is REVIEWED, never paged', async () => {
    for (const m of [aq({ overflowLost: 1 }), aq({}, { refusal_write_failed: 3 })]) {
      expect(await run('audit_queue_stalled', m)).toEqual([]);
      expect(await run('audit_write_failures', m)).toEqual([]);
      expect(await run('refusal_backlog', m)).toHaveLength(1);
    }
  });
});
