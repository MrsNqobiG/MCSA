/**
 * L809: where one page of the expert's queue starts and ends. "Next" carries on after the last ticket he saw, not at a place in the list:
 * when tickets on the pages he has passed are claimed or closed, the rest move up, and a counted place skipped the men in between.
 */
type After = { tier: number; at: string; id: string };
/** a ticket with no tier yet sorts last */
export const NO_TIER = 99;

/** When a ticket came, in whole microseconds: a JavaScript Date keeps only milliseconds, and two men can come in the same one. */
export const AT_US = `(extract(epoch FROM created_at) * 1000000)::bigint`;

/** The last ticket he saw, as the Next link carries it: its tier then, when it came, and its id. It is all here and never looked up, so it
 *  still holds when that ticket is gone (he deleted his account). Anything else is ignored. */
export function readAfter(value: string | null): After | null {
  const m = /^(\d{1,2})\.(\d{1,16})\.([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.exec(value ?? '');
  return m ? { tier: Number(m[1]), at: m[2], id: m[3] } : null;
}
export const writeAfter = (t: { severity_tier: number | null; at_us: string; id: string }) => `${t.severity_tier ?? NO_TIER}.${t.at_us}.${t.id}`;

/** What the line and the links say. @param before how many open tickets are ahead of this page's first */
export function pageOf(before: number, shown: number, total: number, size: number) {
  const left = Math.max(0, total - before - shown), page = Math.ceil(before / size) + 1;
  return { page, pages: page + Math.ceil(left / size), from: shown ? before + 1 : 0, to: before + shown, nextCount: Math.min(size, left) };
}
