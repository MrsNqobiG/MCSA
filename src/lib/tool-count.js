// F364 (PR-52): how many times he finished each tool, per week, counted on his phone from the uses kept there. Counting only: no ratings, no times of day.
import { toolAt } from './better-man-tools.js';
import { dayOf, weekStart } from './goals.js';
/** @typedef {import('./better-man-tools.js').ToolUse} ToolUse */
/** @typedef {{ from: string, tools: { tool: string, n: number[] }[] }} ToolCount `from`: the Monday of the first week; `n`: one number a week, oldest first */

/** @param {number} monday @param {number} weeks whole calendar weeks, so a clock change never moves a Monday */
const step = (monday, weeks) => { const d = new Date(monday); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + weeks * 7).getTime(); };
/** @param {ToolUse[]} uses @param {number} weeks @param {number} now @returns {ToolCount} */
export function countTools(uses, weeks, now = Date.now()) {
  const starts = Array.from({ length: weeks }, (_, i) => step(weekStart(now), i - weeks + 1));
  /** @type {Map<string, number[]>} */
  const by = new Map();
  for (const u of uses) {
    const id = toolAt(u.tool)?.id, w = starts.indexOf(weekStart(u.at)); if (!id || w < 0) continue;
    const n = by.get(id) ?? Array(weeks).fill(0); n[w]++; by.set(id, n);
  }
  return { from: dayOf(starts[0]), tools: [...by].map(([tool, n]) => ({ tool, n })).sort((a, b) => sum(b.n) - sum(a.n) || a.tool.localeCompare(b.tool)) };
}
/** @param {number[]} n */
export const sum = (n) => n.reduce((a, b) => a + b, 0);
/** all tools together, one number a week @param {ToolCount} c */
export const perWeek = (c) => (c.tools[0]?.n ?? []).map((_, i) => sum(c.tools.map((t) => t.n[i])));
/** the Monday of each week @param {ToolCount} c */
export const mondays = (c) => perWeek(c).map((_, i) => step(new Date(`${c.from}T00:00:00`).getTime(), i));
