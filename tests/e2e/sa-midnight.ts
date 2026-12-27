/**
 * L790: a huddle and a weekly Fireside belong to one South African day, so a test of one can't run across midnight. Those tests used to
 * skip themselves near it, and CI fails on a skip. Now they wait for the new day, and only when midnight falls inside the time they need.
 */
const DAY = 86_400_000;
/** South African clock time: read it with the getUTC… methods */
export const saNow = (now = Date.now()) => new Date(now + 2 * 3_600_000);
/** How long to wait so that the next `needs` ms all fall on one South African day: 0 unless midnight is nearer than that. */
export const msToWait = (needs: number, now = Date.now()): number => {
  const left = DAY - (saNow(now).getTime() % DAY);
  return left > needs ? 0 : left + 1_000;
};
/** Sets this test's time limit to `limit`, and waits first if the day would change within it. The wait is not taken from the limit. */
export async function onOneDay(t: { setTimeout(ms: number): void }, limit: number): Promise<void> {
  const wait = msToWait(limit);
  t.setTimeout(limit + wait);
  if (wait) await new Promise((r) => setTimeout(r, wait));
}
