import { describe, expect, it } from 'vitest';
import { countTools, mondays, perWeek, sum } from '../../src/lib/tool-count.js';

/** F364 — the count a man may send: whole weeks from Monday, each finish once, nothing older, nothing we don't know. */
const now = new Date(2026, 11, 30, 12).getTime(); // a Wednesday
const at = (d: number, h = 9) => new Date(2026, 11, d, h).getTime();
describe('the tool count', () => {
  it('counts each week from its Monday, and joins the two addresses of a breathing tool', () => {
    const c = countTools([{ tool: 'box', at: at(28, 0) }, { tool: 'box-breathing', at: at(30) }, { tool: 'grounding', at: at(27, 23) }, { tool: 'grounding', at: at(21, 0) }, { tool: 'not-ours', at: at(29) }], 12, now);
    expect(c.from).toBe('2026-10-12'); expect(c.tools.map((t) => [t.tool, t.n.slice(-2)])).toEqual([['box-breathing', [0, 2]], ['grounding', [2, 0]]]);
    expect(perWeek(c)).toHaveLength(12); expect(sum(perWeek(c))).toBe(4); expect(new Date(mondays(c)[11]).getDate()).toBe(28); expect(mondays(c).every((m) => new Date(m).getDay() === 1)).toBe(true);
  });
  it('leaves out what is older than the first week, and what is in the future; no answer about how it helped is in it', () => {
    const c = countTools([{ tool: 'box', at: new Date(2026, 9, 11, 23, 59).getTime() }, { tool: 'box', at: new Date(2026, 9, 12).getTime(), helped: 'Not really' }, { tool: 'box', at: new Date(2027, 0, 5).getTime() }], 12, now);
    expect(c.tools).toEqual([{ tool: 'box-breathing', n: [1, ...Array(11).fill(0)] }]); expect(JSON.stringify(c)).not.toContain('Not really');
    expect(countTools([], 12, now).tools).toEqual([]);
  });
});
