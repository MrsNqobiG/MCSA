// Better Man, courses part (Screens List §3: BM-01..BM-04, L2, N115). Pure rules; no network call, no AI.
// The courses are DEMO copy (config/better-man-core.v0.json status): no verified expert wrote or signed them.
// Plans are his existing encrypted goals (goals.js / goals-store.js): templateGoalInput gives newGoal() its input.
import cfg from '../../config/better-man-core.v0.json';

/** @typedef {(typeof cfg.courses)[number]} Course */
/** @typedef {Course['lessons'][number]} Lesson */
/** @typedef {Course['templates'][number]} Template */

export const BETTER_MAN_CORE = cfg;
/** BM-01 shown once on this phone (a plain "seen" flag: nothing about him; log-out wipes localStorage) */
export const BM01_SEEN_KEY = 'mcsa.bm01-seen.v1';

/** @param {unknown} id @returns {Course | null} */
export function courseById(id) {
  return cfg.courses.find((c) => c.id === id) ?? null;
}

/** @param {Course} course @param {unknown} lessonId @returns {Lesson | null} */
export function lessonOf(course, lessonId) {
  return course.lessons.find((l) => l.id === lessonId) ?? null;
}

/** The lesson after this one, or null at the end of the course. @param {Course} course @param {string} lessonId */
export function nextLesson(course, lessonId) {
  const i = course.lessons.findIndex((l) => l.id === lessonId);
  return i >= 0 ? (course.lessons[i + 1] ?? null) : null;
}

/** N115: the templates offered for a course (every course has at least one; an unknown course gives none). @param {unknown} courseId */
export function templatesFor(courseId) {
  return courseById(courseId)?.templates ?? [];
}

/**
 * N115: a template (or his edited version of it) as the input goals.js newGoal() takes.
 * @param {{ theme: string, title: string, when: string, will: string }} t
 */
export function templateGoalInput(t) {
  return { theme: t.theme, title: String(t.title ?? ''), when: String(t.when ?? ''), will: String(t.will ?? '') };
}
