// ST-16 (L1121): his goals, steps, days and Plan journal answers as plain text, for a file he keeps himself. Made on his phone; nothing is sent.
import { ifThen, dayOf } from './goals.js';
import { PLANS_COPY } from './plans.js';

const J = PLANS_COPY.journal;
/** @param {import('./plans.js').PlanJournal} e the same words he was asked with (F119) */
const answers = (e) => [
  ...J.woop.map((/** @type {{ id: string, label: string }} */ q) => [q.label + ':', e[/** @type {'wish'} */ (q.id)]]),
  [J.ifThen.label + ':', e.ifPart || e.thenPart ? `If ${e.ifPart || '…'}, then I ${e.thenPart || '…'}` : ''],
  ...J.reflect.map((/** @type {{ id: string, prompt: string }} */ q) => [q.prompt, e[/** @type {'did'} */ (q.id)]]),
  ['Grateful for:', e.gratitude]
].filter(([, said]) => said).map(([q, said]) => `    ${q} ${said}`);

/** @param {{ goal: import('./goals.js').Goal, journals: import('./plans.js').PlanJournal[] }[]} rows @param {number} [now] */
export function goalsText(rows, now = Date.now()) {
  const head = `My goals (Men's Conference SA), exported ${dayOf(now)}. ${rows.length} ${rows.length === 1 ? 'goal' : 'goals'}. Only you have this file.`;
  return [head, ...rows.map(({ goal: g, journals }) => [
    `\n--- ${g.title}${g.finished ? ` (finished ${dayOf(g.finished)})` : g.status === 'paused' ? ' (paused)' : ''}`,
    `Started ${dayOf(g.created)}`,
    ifThen(g.step),
    ...(g.log.length ? ['Days:', ...g.log.map((l) => `    ${l.day}: ${l.outcome === 'done' ? 'done' : 'not today'}`)] : ['No days marked yet.']),
    ...journals.flatMap((e) => [`Journal, ${dayOf(e.at)}:`, ...answers(e)])
  ].join('\n'))].join('\n') + '\n';
}
