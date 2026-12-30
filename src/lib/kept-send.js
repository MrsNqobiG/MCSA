import cfg from '../../config/crisis-retry.v0.json';

const SLOW_MS = 1000;
/** Is his answer in the copy on the phone? No, or a fault: there is no copy. Too slow is not "gone": the copy counts as there. @param {Promise<boolean>} marking @returns {Promise<boolean>} */
export const inTime = (marking) => Promise.race([marking.catch(() => false), new Promise((/** @type {(yes: boolean) => void} */ ok) => setTimeout(() => ok(true), SLOW_MS))]);

/**
 * Requests for a person that waited on this phone for his yes, now that he has given it. They go by the phone's own queue, never by the live request
 * of this page (help-request.js): the queue knows whose they are, sends them with his name or not at all, and keeps them where nobody is signed in. So a
 * press for now is never in their way, nor they in its. The queue is tried on the same bounded schedule as a live request; after that it goes on by
 * itself (when signal is back, at each age step, at the next open).
 *
 * @typedef {{ clientRef: string | undefined, tappedAt: number | undefined }} Kept
 * @param {{ mark: (ref: string | undefined, marks: Record<string, unknown>) => Promise<boolean>, keep: (body: Record<string, unknown>) => Promise<unknown>, flush: () => Promise<unknown>, post: (body: Record<string, unknown>) => Promise<unknown>, say: (going: boolean) => void }} page
 *   mark: writes his answer into the copy; false: there is none. keep: puts a copy back. flush: a round of the queue that begins now. post: one try of
 *   a request this phone can't keep. say: whether any of them is still on its way.
 */
export function createKeptSender(page) {
  /** @type {Map<string | undefined, { body: Record<string, unknown>, loose: boolean }>} not answered yet; loose: this phone would not keep it, so this page holds it */
  const going = new Map();
  let timer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined), step = 0, running = false;
  async function round() {
    clearTimeout(timer);
    if (running) return; // it looks again when it is done
    running = true;
    try {
      await page.flush();
      for (const one of [...going.values()]) if (one.loose) await page.post(one.body);
    } catch { /* tried again below */ } finally { running = false; }
    if (going.size && ++step < cfg.attemptsAtSeconds.length) timer = setTimeout(round, (cfg.attemptsAtSeconds[step] - cfg.attemptsAtSeconds[step - 1]) * 1000);
  }
  return {
    /** @param {Kept[]} them @param {Record<string, unknown>} [marks] what he answered @returns {Promise<void>} settles after the first try */
    async go(them, marks = {}) {
      if (!them.length) return;
      for (const k of them) going.set(k.clientRef, { body: { source: 'help', hint: 'not_safe', consented: true, clientRef: k.clientRef, tappedAt: k.tappedAt, ...marks }, loose: false });
      page.say(true);
      for (const k of them) {
        const there = await inTime(page.mark(k.clientRef, marks));
        const one = going.get(k.clientRef);
        if (there || !one) continue;
        if (!k.clientRef) { this.answered(undefined); continue; } // with no reference a second copy could be a second request: it was answered, or cleared
        try { await page.keep(one.body); } catch { one.loose = true; } // sent twice it is still one request: MCSA knows it by its reference
      }
      step = 0;
      await round();
    },
    /** MCSA has answered it, whatever the answer; or it can't go as his now. @param {string | undefined} ref @returns {boolean} it was one of these */
    answered(ref) {
      if (!going.delete(ref)) return false;
      if (!going.size) { clearTimeout(timer); page.say(false); }
      return true;
    },
    /** kept by this page alone @param {string | undefined} ref */
    loose: (ref) => going.get(ref)?.loose === true,
    /** log-out, deletion, wipe. @returns {boolean} one was held by this page alone, and is lost */
    stop() {
      if (!going.size) return false;
      const lost = [...going.values()].some((one) => one.loose);
      going.clear(); clearTimeout(timer); page.say(false);
      return lost;
    }
  };
}
