// F3 (N27, MJ-23, PF-06, N101): what the server knows he did, plus the steps of his Plans, which never leave this phone.
// A day with a Plan step done is a day he showed up (goals.js, L431), shown beside the server's total, not inside it.
import { read, type Failed } from './recovered-client';
import { loadGoals } from './goals-store.js';
import { milestoneById } from './do-over-milestones.js';
import type { Progress, PublicFace } from './server/progress';

export type { PublicFace };
type MyMilestone = { id: string; title: string; line: string; on: string };
export type Mine = {
  state: 'ok';
  /** the days the server holds: a total that only grows, the same on every phone */
  days: string[];
  /** other days, known only from Plan steps on this phone: they go when a Plan or this phone's copy goes, so never in the total */
  planDays: number;
  milestones: MyMilestone[];
  week: { days: number; backed: number; steps: number };
  /** his Plans could not be read on this phone, so their steps are missing from the numbers */
  plansUnread: boolean;
};

export function combine(p: Progress, doneDays: string[], plansUnread = false): Mine {
  const planOnly = [...new Set(doneDays)].filter((d) => !p.days.includes(d));
  const steps = [...doneDays].sort();
  const reached = [...p.milestones, ...(steps.length ? [{ kind: 'first-plan-step', reachedOn: steps[0] }] : [])];
  const milestones = reached.flatMap((m) => { const d = milestoneById(m.kind); return d ? [{ ...d, on: m.reachedOn }] : []; });
  return {
    state: 'ok', days: [...p.days].sort(), planDays: planOnly.length, plansUnread, milestones: milestones.sort((a, b) => b.on.localeCompare(a.on)),
    week: { days: [...p.days, ...planOnly].filter((d) => d >= p.weekStart).length, backed: p.backedThisWeek, steps: steps.filter((d) => d >= p.weekStart).length }
  };
}

const PHONE_MS = 300; // a phone normally answers within this: then he sees one answer, not two
/** @param soon F331: the phone can take seconds. Then what the server knows is given here first, without any Plan steps, and the whole is returned when the phone has answered */
export async function loadMine(f: typeof fetch, soon?: (part: Mine) => void): Promise<Mine | Failed> {
  const phone = loadGoals().catch(() => null), r = await read(f, '/api/me/progress');
  if (r.state !== 'ok') return r;
  const p = r.body.progress as Progress | undefined;
  if (!p || ![p.days, p.milestones].every(Array.isArray)) return { state: 'error' };
  const slow = soon && setTimeout(() => soon(combine(p, [])), PHONE_MS);
  const plans = await phone; clearTimeout(slow);
  const done = (plans?.goals ?? []).flatMap((g) => g.goal.log.filter((l) => l.outcome === 'done').map((l) => l.day));
  return combine(p, done, !plans || plans.unreadable > 0);
}

export async function loadPublicFace(f: typeof fetch): Promise<{ state: 'ok'; face: PublicFace } | Failed> {
  const r = await read(f, '/api/me/public');
  if (r.state !== 'ok') return r;
  const face = r.body.public as PublicFace | null;
  return face && Array.isArray(face.rooms) ? { state: 'ok', face } : { state: 'error' };
}

/** "Monday 22 December 2026" for a YYYY-MM-DD day, whatever the phone's own time zone. */
export const longDay = (day: string): string => new Date(day + 'T00:00:00Z').toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
