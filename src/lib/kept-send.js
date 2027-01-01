import cfg from '../../config/crisis-retry.v0.json';
import { saidAt } from './offline-queue.js';

const SLOW_MS = 1000, at = cfg.attemptsAtSeconds;
/** Is his answer in the copy on the phone? No, or a fault: there is no copy. Too slow is not "gone": the copy counts as there.
 *  @template [S=true] @param {Promise<boolean>} marking @param {S} [slow] what too slow counts as @returns {Promise<boolean | S>} */
export const inTime = (marking, slow = /** @type {S} */ (true)) => Promise.race([marking.catch(() => false), new Promise((/** @type {(yes: S) => void} */ ok) => setTimeout(() => ok(slow), SLOW_MS))]);

/**
 * Requests for a person that waited on this phone for his yes, now that he has given it. They go by the phone's own queue, never by the live request
 * of this page (help-request.js): the queue knows whose they are, sends them with his name or not at all, and keeps them where nobody is signed in. So a
 * press for now is never in their way, nor they in its.
 *
 * The queue is tried on the same schedule as a live request, and then at its last step for as long as the page is open: he is told that we are still trying.
 * What he answered is known here from the moment he taps, and is added to whatever is sent (`withHis`): a copy that was read before his answer was
 * written into it, or that the phone could not change, still goes with it. After every round of the queue (`rest`) this page sends what only it holds, and
 * finds out which copies are gone without an answer: another tab sent it, or cleared the phone.
 *
 * @typedef {{ clientRef: string | undefined, tappedAt: number | undefined, pressedAt?: number }} Kept
 * @typedef {{ body: Record<string, unknown>, marks: Record<string, unknown>, loose: boolean, set: boolean, slow: boolean }} Going loose: this phone would not keep it, so this page holds it. set: its copy has been looked for. slow: the phone had not said in time whether there is one
 * @param {{ mark: (ref: string | undefined, marks: Record<string, unknown>) => Promise<boolean>, keep: (body: Record<string, unknown>) => Promise<unknown>, flush: () => Promise<unknown>, post: (body: Record<string, unknown>, alone: boolean) => Promise<unknown>, say: (going: boolean) => void, gone: () => void }} page
 *   mark: writes his answer into the copy; false: there is none. keep: puts a copy back. flush: a round of the queue that begins now, `rest` with it. post: one
 *   try of a request from here; alone: this phone can't keep it. say: whether any of them is still on its way. gone: a copy went without an answer to this page.
 */
export function createKeptSender(page) {
  /** @type {Map<string | undefined, Going>} not answered yet */
  const going = new Map();
  let timer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined), step = 0, running = false;
  const held = () => [...going.values()].filter((one) => one.loose).length;
  const none = () => { if (!going.size) { clearTimeout(timer); page.say(false); } };
  async function round() {
    clearTimeout(timer);
    if (running) return; // it looks again when it is done
    running = true;
    try { await page.flush(); } catch { /* tried again below */ } finally { running = false; }
    step++;
    const next = Math.min(step, at.length - 1);
    if (going.size) timer = setTimeout(round, (at[next] - at[next - 1]) * 1000);
  }
  /** MCSA has answered it, whatever the answer; or it can't go as his now. @param {string | undefined} ref @returns {boolean} it was one of these */
  function answered(ref) {
    if (!going.delete(ref)) return false;
    none();
    return true;
  }
  return {
    /** @param {Kept[]} them @param {Record<string, unknown>} [marks] what he answered @param {Promise<Record<string, unknown>>} [more] what is still being looked up about his answer @returns {Promise<void>} settles after the first try */
    async go(them, marks = {}, more = undefined) {
      if (!them.length) return;
      const body = (/** @type {Kept} */ k) => ({ source: 'help', hint: 'not_safe', consented: true, clientRef: k.clientRef, tappedAt: k.tappedAt ?? -1, ...(k.pressedAt === undefined ? {} : { pressedAt: k.pressedAt }), ...marks }); // -1: nobody can say when, never "just now"
      for (const k of them) going.set(k.clientRef, { body: body(k), marks, loose: false, set: false, slow: false });
      page.say(true);
      if (more) marks = { ...marks, ...await more };
      for (const k of them) {
        const one = going.get(k.clientRef);
        if (!one) continue;
        one.marks = marks; one.body = body(k);
        const there = await inTime(page.mark(k.clientRef, marks), null);
        if (going.get(k.clientRef) !== one) continue;
        // with no reference a second copy could be a second request: it was answered, or cleared
        one.slow = there === null;
        if (there === false && !k.clientRef) { answered(undefined); page.gone(); continue; }
        if (there === false) one.loose = !(await inTime(page.keep(one.body).then(() => true), false)); // too slow: this page holds it as well. Sent twice it is still one request: MCSA knows it by its reference
        one.set = true;
      }
      step = 0;
      await round();
    },
    /** what he answered goes with it, however old the copy that is being sent @param {Record<string, unknown>} body @returns {Record<string, unknown>} */
    withHis(body) {
      const one = going.get(/** @type {string | undefined} */ (body.clientRef));
      if (!one) return body;
      const { yesAt, tappedAt: _, ...rest } = one.marks, { saidNo, ...as } = body; // a no from before this yes
      return { ...as, ...(saidNo && yesAt === undefined ? { saidNo } : {}), ...rest, ...saidAt(yesAt) };
    },
    /** is it one of these? @param {string | undefined} ref */
    has: (ref) => going.has(ref),
    /** Those whose copy has been looked for. Asked before the phone is read: one that is kept again after that is not in what was read, and it is not gone */
    settled: () => new Set([...going].filter(([, one]) => one.set).map(([ref]) => ref)),
    /** After a round of the queue. @param {string[] | null} there the references still kept on the phone; null: it could not be read @param {boolean} [broken] nor could the queue, so nothing has gone
     *  from it: this page sends what it knows of @param {Set<string | undefined>} [looked] settled(), from before `there` was read
     *  @returns {Promise<number>} how many the queue can't account for */
    async rest(there, broken = false, looked = this.settled()) {
      for (const [ref, one] of [...going]) {
        if (going.get(ref) !== one) continue; // a log-out came while the one before it was on its way
        if (one.loose || (broken && one.set)) await page.post(one.body, one.loose);
        else if (looked.has(ref) && there && ref && !there.includes(ref)) {
          // the phone was too slow to say that it had no copy: this page holds all of it, so it goes from here. Were it sent before, MCSA knows it by its reference
          if (one.slow) { one.loose = true; await page.post(one.body, true); }
          else if (answered(ref)) page.gone();
        }
      }
      return broken ? going.size : held();
    },
    answered,
    /** Nobody is signed in: none that the phone keeps can go as his now, and he is told that it waits. One held here ends at its own try; one whose answer is still
     *  being written down is not touched. @returns {boolean} there were some */
    signedOut() {
      const waits = [...going].filter(([, one]) => one.set && !one.loose);
      for (const [ref] of waits) going.delete(ref);
      if (waits.length) none();
      return waits.length > 0;
    },
    /** log-out, deletion, wipe, another man. @returns {{ any: boolean, lost: boolean }} any: one had not been answered. lost: one was held by this page alone */
    stop() {
      const was = { any: going.size > 0, lost: held() > 0 };
      if (was.any) { going.clear(); clearTimeout(timer); page.say(false); }
      return was;
    }
  };
}
