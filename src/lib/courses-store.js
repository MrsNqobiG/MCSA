/**
 * courses-store.js — F14: which Better Man lessons he finished, on this phone only, encrypted (private-store.js). A course
 * title can say something about a man, so nothing here is sent. One record per lesson; opening a finished one changes nothing.
 */
import { inTurn, privateStore } from './private-store.js';

const store = privateStore('mcsa-courses');
const DAY = 24 * 60 * 60 * 1000;
export const AGAIN_DAYS = 3;

/** @typedef {{ course: string, lesson: string, at: number, helped?: string, again?: number }} Done */

/** @returns {Promise<{ id: number, value: Done }[]>} */
const rows = async () => /** @type {any} */ ((await store.list()).records);
/** @param {Done} d @param {string} course @param {string} lesson */
const is = (d, course, lesson) => d.course === course && d.lesson === lesson;

/** Every lesson he finished. @returns {Promise<Done[]>} */
export const loadDone = async () => (await rows()).map((r) => r.value);

/** @template T @param {() => Promise<T>} job two quick taps, or two tabs, never undo each other */
const turn = (job) => inTurn('mcsa-courses', job);
/** He finished it. Finished again once "see it again" has come due, that wish is met. @param {string} course @param {string} lesson @param {number} now */
export const markDone = (course, lesson, now) => turn(async () => {
  const r = (await rows()).find((x) => is(x.value, course, lesson));
  if (!r) await store.add({ course, lesson, at: now });
  else if (dueAgain([r.value], now).length) await store.update(r.id, (v) => ({ ...v, again: undefined }));
});
/** @param {string} course @param {string} lesson */
export const markNotDone = (course, lesson) => turn(async () => {
  for (const r of await rows()) if (is(r.value, course, lesson)) await store.remove(r.id);
});
/** His answer, or when to show it again. @param {string} course @param {string} lesson @param {Partial<Done>} change */
export const noteOn = (course, lesson, change) => turn(async () => {
  const r = (await rows()).find((x) => is(x.value, course, lesson));
  if (!r) throw new Error('gone');
  await store.update(r.id, (v) => ({ ...v, ...change }));
});

/** @param {Done[]} done @param {{ id: string, lessons: { id: string }[] }} course */
export const doneIn = (done, course) => course.lessons.filter((l) => done.some((d) => is(d, course.id, l.id))).length;
/** the first lesson he has not finished, or null @template {{ id: string }} L @param {Done[]} done @param {{ id: string, lessons: L[] }} course @returns {L | null} */
export const nextUp = (done, course) => course.lessons.find((l) => !done.some((d) => is(d, course.id, l.id))) ?? null;
/** lessons he asked to see again, once their day has come @param {Done[]} done @param {number} now */
export const dueAgain = (done, now) => done.filter((d) => d.again !== undefined && d.again <= now);
/** @param {number} now */
export const againAt = (now) => now + AGAIN_DAYS * DAY;
