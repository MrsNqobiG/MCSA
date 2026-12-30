// ST-17 Dead-zone forecast (F66; operator 19 Oct, and 23 Dec: "Forecast only"). The phone notes, hour by hour, whether MCSA
// answered it, and from that says when its signal usually drops. It promises nothing more: a web app cannot wake itself to
// save things ahead. Kept on this phone only, never sent, no location. On unless he switches it off (the 612 list: "men who
// leave the forecast on"). Log-out clears it with everything else on this phone (MockupApp wipeDevice), so it then starts learning
// again and is switched on again; "Forget what it learned" clears it any time.
// What is kept is small on purpose (a shared phone): today's hours, and for each hour of the day a count of days. No list of
// dates, so it cannot be read as a diary of when the app was opened.
const DEAD_ZONE_KEY = 'mcsa.deadzone.v1';
/** older days fade once it has this many, so the forecast follows a change of routine */
export const DAYS_KEPT = 28;
/** days with notes before it says anything */
export const DAYS_NEEDED = 7;
/** an hour counts once it was seen on this many days, and lost on at least half of them */
const DAYS_PER_HOUR = 3;
const HOURS = 24;

/**
 * `today`: the hours of `day` in which MCSA answered, and in which it did not (one bit an hour). `seen[h]`, `lost[h]`: on how
 * many earlier days hour h had any note, and had no answer at all. `days`: how many earlier days had notes.
 */
export type Learned = { on: boolean; day: string; today: [number, number]; days: number; seen: number[]; lost: number[] };
export type Forecast = { state: 'off' } | { state: 'learning'; days: number } | { state: 'steady'; days: number } | { state: 'drops'; days: number; spans: string[] };

export const fresh = (on = true): Learned => ({ on, day: '', today: [0, 0], days: 0, seen: Array<number>(HOURS).fill(0), lost: Array<number>(HOURS).fill(0) });
const mask = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) ? n & 0xffffff : 0);
const counts = (v: unknown) => (Array.isArray(v) && v.length === HOURS ? v.map((n) => (typeof n === 'number' && n >= 0 && n <= DAYS_KEPT ? n : 0)) : null);
/** Whatever is in storage, read safely: anything odd is dropped. */
export function learnedFrom(raw: string | null): Learned {
  try {
    const j = JSON.parse(raw ?? 'null') as Partial<Record<keyof Learned, unknown>> | null;
    if (!j || typeof j !== 'object') return fresh();
    const seen = counts(j.seen), lost = counts(j.lost), today = Array.isArray(j.today) ? j.today : [];
    if (!seen || !lost) return fresh(j.on !== false);
    return {
      on: j.on !== false, day: typeof j.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(j.day) ? j.day : '', today: [mask(today[0]), mask(today[1])],
      days: typeof j.days === 'number' && j.days >= 0 && j.days <= DAYS_KEPT ? j.days : 0, seen, lost: lost.map((n, h) => Math.min(n, seen[h]))
    };
  } catch { return fresh(); }
}
const dayOf = (at: Date) => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
/** The day that is over goes into the counts. An hour is lost only if nothing was answered in it that day. */
function closed(l: Learned): Learned {
  const [ok, no] = l.today;
  if (!(ok | no)) return l;
  const fade = l.days >= DAYS_KEPT ? (DAYS_KEPT - 1) / DAYS_KEPT : 1;
  return {
    ...l, today: [0, 0], days: Math.min(DAYS_KEPT, l.days * fade + 1),
    seen: l.seen.map((n, h) => n * fade + ((ok | no) >> h & 1)), lost: l.lost.map((n, h) => n * fade + ((no & ~ok) >> h & 1))
  };
}
/** One note added: in this hour MCSA answered, or did not. Returns the same object when there is nothing new to keep. */
export function noted(l: Learned, answered: boolean, at: Date): Learned {
  if (!l.on) return l;
  const day = dayOf(at), bit = 1 << at.getHours();
  if (day === l.day && l.today[answered ? 0 : 1] & bit) return l;
  const base = day === l.day ? l : { ...closed(l), day };
  return { ...base, today: answered ? [base.today[0] | bit, base.today[1]] : [base.today[0], base.today[1] | bit] };
}
const hh = (h: number) => `${String(h % HOURS).padStart(2, '0')}:00`;
export function forecast(l: Learned): Forecast {
  if (!l.on) return { state: 'off' };
  const all = closed(l), days = Math.round(all.days);
  if (days < DAYS_NEEDED) return { state: 'learning', days };
  const drops = Array.from({ length: HOURS }, (_, h) => h).filter((h) => all.seen[h] >= DAYS_PER_HOUR - 0.01 && all.lost[h] * 2 >= all.seen[h] - 0.01);
  if (!drops.length) return { state: 'steady', days };
  if (drops.length === HOURS) return { state: 'drops', days, spans: ['all day'] };
  const runs: [number, number][] = [];
  for (let i = 0; i < drops.length; i++) {
    const from = drops[i];
    while (drops[i + 1] === drops[i] + 1) i++;
    runs.push([from, drops[i] + 1]);
  }
  // a run up to midnight and one from midnight are one stretch of the night
  if (runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][1] === HOURS) { const first = runs.shift()!; runs[runs.length - 1][1] = HOURS + first[1]; }
  return { state: 'drops', days, spans: runs.map(([from, to]) => `${hh(from)} to ${hh(to)}`) };
}

/** Read this phone. null: the phone will not let the app read its own notes, so it cannot learn. */
export function readLearned(): Learned | null { try { return learnedFrom(localStorage.getItem(DEAD_ZONE_KEY)); } catch { return null; } }
/** false when the phone would not keep it */
export function writeLearned(l: Learned): boolean { try { localStorage.setItem(DEAD_ZONE_KEY, JSON.stringify(l)); return true; } catch { return false; } }
/** Called when MCSA answered a page, or did not. Never throws, never waits, never sends; writes only when there is something new. */
export function noteSignal(answered: boolean, at = new Date()): void {
  try {
    const l = readLearned();
    if (!l) return;
    const next = noted(l, answered, at);
    if (next !== l) writeLearned(next);
  } catch { /* a note that cannot be kept changes nothing for him */ }
}
