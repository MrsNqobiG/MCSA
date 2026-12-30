import { describe, expect, it } from 'vitest';
import { judge, lineOf, type Facts } from '../../src/lib/server/staff-status';

/** F220 (PR-06, X-24) — what each count means in words. A part that gave no answer is never called fine. */
const WELL: Facts = { roster: { first: 2, backup: 1 }, alerts: { mode: 'push', late: 0 }, requests: { waiting: 0, oldestSeconds: 0, returned: 0 }, posts: 3, log: { waiting: 0, lost: 0 }, watch: { problems: 0, ageSeconds: 20 } };
const state = (f: Partial<Facts>, id: string) => { const c = judge({ ...WELL, ...f }, 120).find((x) => x.id === id)!; return [c.state, c.line]; };
describe('the staff status page', () => {
  it('all well is one short line', () => { const c = judge(WELL, 120); expect(c.map((x) => x.state)).toEqual(Array(6).fill('ok')); expect(lineOf(c)).toEqual({ well: true, text: 'Everything is working.' }); });
  it('no answer is "can\'t tell", for every part', () => {
    const c = judge({ roster: null, alerts: null, requests: null, posts: null, log: null, watch: null }, 120); expect(c.map((x) => x.state)).toEqual(Array(6).fill('unknown')); expect(lineOf(c).well).toBe(false);
    expect(state({ watch: { problems: 0, ageSeconds: null } }, 'watch')[0]).toBe('unknown');
  });
  it('says what is wrong, in words', () => {
    expect(state({ roster: { first: 0, backup: 1 } }, 'roster')).toEqual(['down', 'No professional is on call. 1 backup is ready.']); expect(state({ roster: { first: 1, backup: 0 } }, 'roster')).toEqual(['look', '1 professional is on call. There is no backup.']);
    expect(state({ alerts: { mode: 'none', late: 0 } }, 'alerts')[0]).toBe('down'); expect(state({ alerts: { mode: 'fake', late: 0 } }, 'alerts')[1]).toContain('demo'); expect(state({ alerts: { mode: 'push', late: 2 } }, 'alerts')).toEqual(['down', '2 alerts have not gone out after a minute.']);
    expect(state({ requests: { waiting: 1, oldestSeconds: 30, returned: 0 } }, 'requests')[0]).toBe('look'); expect(state({ requests: { waiting: 2, oldestSeconds: 240, returned: 1 } }, 'requests')).toEqual(['down', '2 are waiting for a professional. The longest has waited 4 minutes. 1 was given back by a professional.']);
    expect(state({ log: { waiting: 2, lost: 0 } }, 'log')[0]).toBe('look'); expect(state({ log: { waiting: 0, lost: 1 } }, 'log')).toEqual(['down', '1 line was lost since the app last started.']);
    expect(state({ watch: { problems: 1, ageSeconds: 5 } }, 'watch')).toEqual(['look', 'They found 1 problem an admin must look at.']); expect(state({ watch: { problems: 0, ageSeconds: 7300 } }, 'watch')[1]).toContain('2 hours');
  });
  it('the line leads with the worst and counts the rest', () => expect(lineOf(judge({ ...WELL, roster: { first: 1, backup: 0 }, log: { waiting: 0, lost: 4 } }, 120)).text).toBe('The log of what staff do: 4 lines were lost since the app last started. And 1 more.'));
});
