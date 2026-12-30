/**
 * plans-export.ts — ST-16 (F69): his Plans as plain text for a file he keeps. Nothing is sent: the text is built on
 * his phone from what is stored on his phone. ⟦COPY-UNREVIEWED⟧ the head line and the labels are new copy.
 */
import { THEMES, type Goal, type LookBack } from './goals.js';
import { PLANS_COPY, type PlanJournal } from './plans.js';
import { when } from './journal.js';

export type ExportRow = { goal: Goal; journals: PlanJournal[] };

const J = PLANS_COPY.journal;
/** the question he answered, in the order the journal page asks them */
const ASKED: [keyof PlanJournal, string][] = [
  ...J.woop.map((w) => [w.id, w.prompt] as [keyof PlanJournal, string]),
  ['ifPart', J.ifThen.ifPrompt], ['thenPart', J.ifThen.thenPrompt],
  ...J.reflect.map((r) => [r.id, r.prompt] as [keyof PlanJournal, string]),
  ['gratitude', 'One thing I was grateful for']
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** one line, so nothing he typed can pass for a heading of this file */
const line = (s: unknown) => String(s ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
/** his answer, every line of it indented under the question */
const block = (s: unknown) => String(s ?? '').trim().replace(/\r\n?/g, '\n').replace(/\n/g, '\n  ');
const days = (g: Goal, outcome: 'done' | 'not_today') => g.log.filter((l) => l.outcome === outcome).map((l) => l.day).sort();

export function plansText(rows: ExportRow[], now = Date.now(), more: { oldWords?: LookBack[]; unreadable?: number } = {}): string {
  const lost = more.unreadable ?? 0;
  const head = `My Plans (Men's Conference SA), exported ${when(now)}. ${rows.length} ${rows.length === 1 ? 'Plan' : 'Plans'}. Only you have this file.`
    + (lost ? `\nNOT COMPLETE: ${lost} saved ${lost === 1 ? 'item' : 'items'} on the phone could not be opened, so ${lost === 1 ? 'it is' : 'they are'} not in this file.` : '')
    + '\nNot in this file: who you asked to back a Plan.';
  const parts = rows.map(({ goal: g, journals }) => {
    const done = days(g, 'done'), not = days(g, 'not_today');
    const lines = [
      `\n=== ${line(g.title)}`,
      `Theme: ${THEMES.find((t) => t.id === g.theme)?.name ?? g.theme}`,
      `Started: ${when(g.created)}${g.reached ? ` · reached ${g.reached}` : g.status === 'paused' ? ' · paused' : ''}`,
      `Step: When ${line(g.step.when)}, I will ${line(g.step.will)}`,
      `Days I showed up: ${done.length}${done.length ? ` (${done.join(', ')})` : ''}`
    ];
    if (not.length) lines.push(`Days I said "not today": ${not.length} (${not.join(', ')})`);
    if (g.remind) lines.push(`Reminder: ${g.remind.days.map((d) => DAYS[d] ?? '?').join(', ')} at ${line(g.remind.at)}`);
    for (const j of [...journals].sort((a, b) => a.at - b.at)) {
      lines.push(`\n--- Journal, ${when(j.at)}`);
      for (const [id, asked] of ASKED) { const said = block(j[id]); if (said) lines.push(`${asked}\n  ${said}`); }
    }
    return lines.join('\n');
  });
  const old = (more.oldWords ?? []).slice().sort((a, b) => (a.day < b.day ? -1 : 1));
  if (old.length) parts.push(['\n=== Older look-backs', ...old.map((l) => `\n--- ${l.day}${l.worked ? `\nWhat worked\n  ${block(l.worked)}` : ''}${l.next ? `\nNext week\n  ${block(l.next)}` : ''}`)].join('\n'));
  return [head, ...parts].join('\n') + '\n';
}
