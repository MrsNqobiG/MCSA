import cfg from '../../../config/paper-topics.v0.json';
import topics from '../../../config/sensitive-lessons.v0.json';
import { THEMES } from '../goals.js';

/** F249 (PR-38) — headings and common words out of a paper, by fixed rules. No AI, nothing kept: the paper is read once, for him, and forgotten. */
export const MOST_PAPER = 200_000, HEADINGS = 25;
export interface Outline { headings: string[]; words: string[]; topics: string[]; sensitive: boolean }
const SKIP = new Set(cfg.skipHeadings), LEAVE = new Set(cfg.leaveOut), NUMBER = /^(?:chapter\s+)?(?:\d{1,2}(?:\.\d{1,2}){0,2}|[IVX]{1,5})[.):]?\s+(?=\p{L})/iu;
const wordsOf = (s: string) => s.toLowerCase().match(/\p{L}[\p{L}’'-]*/gu) ?? [];

/** "Methods ..... 12" → "Methods": a walk from the end, because a pattern for this is slow on a long row of dots. Four digits are a year, and stay */
function noPage(l: string): string {
  let i = l.length; while (i && l[i - 1] >= '0' && l[i - 1] <= '9') i--;
  if (i === l.length || l.length - i > 3 || !i || !(l[i - 1] === '.' || l[i - 1] === ' ')) return l;
  while (i && (l[i - 1] === '.' || l[i - 1] === ' ')) i--; return l.slice(0, i);
}
/** A heading: a short line that starts with a number or is all capitals, or a short line with a blank one before it; never a sentence. */
function heading(line: string, before: string): string | null {
  if (line.length > 200) return null; // first: the patterns below are slow on one endless line, and no heading is one
  const l = line.trim().replace(/^#{1,4}\s+/, ''), marked = line.trim() !== l || NUMBER.test(l), t = noPage(l.replace(NUMBER, '')).replace(/:$/, '').trim(), n = wordsOf(t).length;
  if (t.length < 3 || t.length > 90 || n < 1 || n > 12 || /[.!?;,]$/.test(t) || !/^[\p{L}“"']/u.test(t)) return null;
  const caps = t === t.toUpperCase() && t !== t.toLowerCase(), alone = !before.trim() && /^\p{Lu}/u.test(t) && n <= 9;
  return marked || caps || alone ? (caps ? t[0] + t.slice(1).toLowerCase() : t) : null;
}
export function outline(paper: string): Outline {
  const lines = paper.slice(0, MOST_PAPER).replace(/\r\n?/g, '\n').split('\n'), headings: string[] = [], seen = new Set<string>();
  for (const [i, line] of lines.entries()) {
    const h = heading(line, lines[i - 1] ?? ''); if (!h || SKIP.has(h.toLowerCase())) continue;
    if (seen.has(h.toLowerCase())) continue; // the contents page and the running title say it again
    seen.add(h.toLowerCase()); headings.push(h); if (headings.length === HEADINGS) break;
  }
  const count = new Map<string, number>(); for (const w of wordsOf(lines.join('\n'))) count.set(w, (count.get(w) ?? 0) + 1);
  const words = [...count].filter(([w, n]) => w.length > 3 && n > 1 && !LEAVE.has(w)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 10).map(([w]) => w);
  const score = Object.entries(cfg.topics).map(([id, list]) => ({ id, n: list.reduce((s, w) => s + (count.get(w) ?? 0), 0) })).filter((x) => x.n >= 3).sort((a, b) => b.n - a.n);
  // one mention is enough. Only a nudge: he ticks it or not, and the two who read the lesson decide
  const sensitive = topics.words.some((w) => count.has(w));
  return { headings, words, topics: score.slice(0, 2).map((x) => THEMES.find((t) => t.id === x.id)!.name), sensitive };
}
