import { WEEKDAY } from './sa-time';
/**
 * F448 (N120, N115) — a goal with blanks. A professional writes "Walk [number] times by [day]"; the man picks the number and the day on his
 * own phone, and only the finished words go into his Plan. Two blanks, each at most once in a goal. Nothing he picks is sent.
 */
export const BLANKS = { '[number]': 'a number he picks', '[day]': 'a day he picks' } as const;
const ANY = /\[[^\]]*\]?|\]/g;
/** false when a goal has a bracket that is not one of ours, or the same blank twice */
export const blanksOk = (goal: string): boolean => { const all = goal.match(ANY) ?? []; return all.every((b) => Object.hasOwn(BLANKS, b)) && new Set(all).size === all.length; };
export const hasBlanks = (goal: string): boolean => goal.includes('[number]') || goal.includes('[day]');
/** as staff read it before a man does */
export const goalSays = (goal: string): string => goal.replace(ANY, (b) => (Object.hasOwn(BLANKS, b) ? `(${BLANKS[b as keyof typeof BLANKS]})` : b));
/** the words with his picks in them, or null while one is missing or can't be: 1 to 99, and a day from today on */
export function fillGoal(goal: string, pick: { number: string; day: string }, today: string): string | null {
  if (goal.includes('[number]') && !/^[1-9]\d?$/.test(pick.number)) return null;
  if (goal.includes('[day]') && (!/^\d{4}-\d\d-\d\d$/.test(pick.day) || pick.day < today)) return null;
  return goal.replace('[number]', pick.number).replace('[day]', () => WEEKDAY.format(new Date(`${pick.day}T12:00:00+02:00`)));
}
