// ST-17 Dead-zone forecast (L1128). Off until he switches it on. Then this phone writes down, for each hour the app was open, only whether
// it had signal: no place, no page, nothing sent. Log-out clears it with the rest (private-wipe.js), and so does the switch.
export const DEAD_ZONE_KEY = 'mcsa.signal.v1';
/** STAND-IN for the operator: how many days are kept, and how many days with a lost hour make it "usual". */
export const DAYS_KEPT = 14, DAYS_NEEDED = 3;

/** One line of 24 marks for each day: '-' not open, 's' signal, 'x' lost at some time in that hour. @typedef {Record<string, string>} Days */
const EMPTY = '-'.repeat(24);
const local = () => { try { return globalThis.localStorage; } catch { return undefined; } };
/** @param {Date} d */
const dayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** What is kept, or null when it is off. Anything that is not ours counts as nothing. @param {Pick<Storage, 'getItem'>} [storage] @returns {Days | null} */
export function readDays(storage = local()) {
  try {
    const kept = storage?.getItem(DEAD_ZONE_KEY);
    if (kept == null) return null;
    const all = JSON.parse(kept);
    return Object.fromEntries(Object.entries(all).filter(([d, h]) => /^\d{4}-\d\d-\d\d$/.test(d) && typeof h === 'string' && /^[-sx]{24}$/.test(h)));
  } catch { return storage ? {} : null; }
}

/** On keeps what is there; off takes everything away. Says whether the phone did it. @param {boolean} on @param {Storage | undefined} [storage] */
export function switchDeadZone(on, storage = local()) {
  try {
    if (!storage) return false;
    if (on) { if (readDays(storage) === null) storage.setItem(DEAD_ZONE_KEY, '{}'); } else storage.removeItem(DEAD_ZONE_KEY);
    return (readDays(storage) !== null) === on;
  } catch { return false; }
}

/** Marks this hour. Lost stays lost for that hour. Does nothing when it is off. @param {boolean} signal @param {Date} [now] @param {Storage | undefined} [storage] */
export function noteSignal(signal, now = new Date(), storage = local()) {
  const days = readDays(storage);
  if (!days) return;
  const day = dayOf(now), hours = days[day] ?? EMPTY, h = now.getHours();
  if (hours[h] === 'x' || (signal && hours[h] === 's')) return;
  days[day] = hours.slice(0, h) + (signal ? 's' : 'x') + hours.slice(h + 1);
  const kept = Object.fromEntries(Object.entries(days).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, DAYS_KEPT));
  try { storage?.setItem(DEAD_ZONE_KEY, JSON.stringify(kept)); } catch { /* the phone is full: this hour is not learned */ }
}

/** Whether there is enough to say anything: some hour seen on DAYS_NEEDED days. @param {Days} days */
export const enough = (days) => [...EMPTY].some((_, h) => Object.values(days).filter((d) => d[h] !== '-').length >= DAYS_NEEDED);

/** The hours his signal usually drops: lost on DAYS_NEEDED days or more, and on at least half the days that hour was seen. @param {Days} days @returns {number[]} */
export function dropHours(days) {
  return [...EMPTY].flatMap((_, h) => {
    const seen = Object.values(days).map((d) => d[h]).filter((m) => m !== '-'), lost = seen.filter((m) => m === 'x').length;
    return lost >= DAYS_NEEDED && lost * 2 >= seen.length ? [h] : [];
  });
}

/** Is a usual drop coming in the next hour? Then it is time to save. @param {Days} days @param {Date} [now] */
export const dropsSoon = (days, now = new Date()) => { const at = dropHours(days), h = now.getHours(); return at.includes((h + 1) % 24) && !at.includes(h); };

/** @param {number} h */
const clock = (h) => `${String(h % 24).padStart(2, '0')}:00`;
/** "18:00 to 20:00 and 23:00 to 00:00": hours that follow each other are one stretch, over midnight too. @param {number[]} hours */
export function inWords(hours) {
  if (hours.length === 24) return 'any time of day';
  const has = new Set(hours), says = hours.filter((h) => !has.has((h + 23) % 24)).map((from) => {
    let to = from; while (has.has(to % 24)) to++;
    return `${clock(from)} to ${clock(to)}`;
  });
  return says.length > 1 ? `${says.slice(0, -1).join(', ')} and ${says.at(-1)}` : (says[0] ?? '');
}
