/**
 * week-store.js — F46 (MJ-24), "Your week in check-ins": only if he turns it on, the last 7 days of his own taps, ENCRYPTED on
 * this phone (operator, 13 Nov: "opt-in and off by default, on his phone only"). Storage is private-store.js; nothing is sent.
 */
import { inTurn, privateStore } from './private-store.js';
import { KEEPS_WEEK } from './private-wipe.js';

const store = privateStore('mcsa-week');
const DAYS = 7, DAY_MS = 86_400_000;
/** South Africa is UTC+2 all year. @param {number} at */
export const dayOf = (at) => new Date(at + 2 * 3_600_000).toISOString().slice(0, 10);
/** the last 7 days, today first @param {number} [now] */
export const lastDays = (now = Date.now()) => Array.from({ length: DAYS }, (_, i) => dayOf(now - i * DAY_MS));
/** @template T @param {() => Promise<T>} job */
const turn = (job) => inTurn('mcsa-week-change', job);

/** @returns {Promise<{ on: boolean, taps: Record<string, string>, unreadable: number }>} day → mood */
export async function readWeek(now = Date.now()) {
  const { records, unreadable } = await store.list();
  const shown = lastDays(now);
  /** @type {Record<string, string>} */
  const taps = {};
  for (const { value: v } of records) if (typeof v.day === 'string' && shown.includes(v.day)) taps[v.day] = String(v.mood);
  return { on: records.some((r) => r.value.on), taps, unreadable };
}
export const turnOn = () => turn(async () => {
  if (!(await store.list()).records.some((r) => r.value.on)) {
    await store.wipe(); // a tap that landed during a log-out must never become the next man's
    await store.add({ on: true });
  }
  localStorage.setItem(KEEPS_WEEK, '1');
});
/** Off, and every tap in it gone. true once it is @returns {Promise<boolean>} */
export const turnOff = () => turn(() => store.wipe());
/** His tap, if he turned this on. The last one of a day counts; anything older than the week goes. @param {string} mood @param {number} at */
export const keepTap = (mood, at) => turn(async () => {
  const { records } = await store.list();
  if (!records.some((r) => r.value.on)) return;
  const day = dayOf(at), shown = lastDays();
  const same = records.find((r) => r.value.day === day);
  if (same) await store.update(same.id, () => ({ day, mood })); else await store.add({ day, mood });
  for (const r of records) if (typeof r.value.day === 'string' && !shown.includes(r.value.day)) await store.remove(r.id);
});
