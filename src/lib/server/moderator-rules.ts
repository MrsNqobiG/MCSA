import firesides from '../../../config/firesides.v0.json';
import moderation from '../../../config/moderation.v0.json';
import runbook from '../../../docs/runbooks/moderator.md?raw';

/** MD-19 (L1152): what a moderator can look up. Every word comes from the files the rooms, the notices and the team use; none is typed here twice. */
export type Part = { title: string; draft: boolean; lines: { text: string; bullet: boolean }[] };
const plain = (s: string) => s.replace(/\*\*|`/g, '').replace(/^\*|\*$/g, '').trim(); // shown as text, never as markup

/** The runbook's `## ` parts: paragraphs and `- ` lists. */
function partsOf(md: string): Part[] {
  return md.split(/^## /m).slice(1).map((s) => {
    const [title, ...rest] = s.split('\n');
    return { title: plain(title), draft: true, lines: rest.map((l) => l.trim()).filter(Boolean).map((l) => (l.startsWith('- ') ? { text: plain(l.slice(2)), bullet: true } : { text: plain(l), bullet: false })) };
  });
}
export const parts: Part[] = [
  { title: 'House rules', draft: false, lines: firesides.houseRules.map((text) => ({ text, bullet: true })) },
  { title: 'What a man reads when you remove something', draft: false, lines: moderation.rules.map((r) => ({ text: `${r.label}: ${r.words}`, bullet: true })) },
  ...partsOf(runbook)
];
/** Every word he typed, in any order; a part whose title matches is shown whole. */
export function find(q: string): Part[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), has = (t: string) => words.every((w) => t.toLowerCase().includes(w));
  return words.length ? parts.map((p) => (has(p.title) ? p : { ...p, lines: p.lines.filter((l) => has(l.text)) })).filter((p) => p.lines.length) : parts;
}
