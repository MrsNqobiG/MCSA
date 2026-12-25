/**
 * F82 — N21: after his request was sent, where is it? A short fixed list of looks (config/crisis-retry.v0.json
 * statusAtSeconds), then only when he asks or comes back to the help screen. Never a loop; his data is prepaid. A look
 * that fails changes nothing: the last thing the server said stays, with the time it said it.
 */
const STATES = ['waiting', 'alerted', 'taken', 'nobody_yet', 'closed'];

/**
 * @param {{ atSeconds: number[], up: () => boolean, set: (s: { state: string, at: number }) => void, fetchImpl?: typeof fetch }} deps
 */
export function createRequestWatch(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @type {{ ref: string, busy: boolean, last: number, timers: ReturnType<typeof setTimeout>[] } | null} */
  let cur = null;

  /** @param {boolean} [asked] he tapped "Check again". Anything else waits 4 s after the last look, however often the page asks (F82 DEFECT) */
  async function look(asked = false) {
    const run = cur;
    if (!run || run.busy || !deps.up() || (!asked && Date.now() - run.last < 4000)) return;
    run.busy = true;
    run.last = Date.now();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await doFetch('/api/crisis/tickets/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: run.ref }), signal: ctrl.signal });
      const j = await res.json();
      if (run === cur && res.ok && j?.ok === true && STATES.includes(j.state)) deps.set({ state: j.state, at: Date.now() });
    } catch { /* no answer: what he reads stays, with its time */ } finally { clearTimeout(t); run.busy = false; }
  }
  function stop() {
    for (const t of cur?.timers ?? []) clearTimeout(t);
    cur = null;
  }
  return {
    look, stop,
    /** @param {string | undefined} ref */
    start(ref) {
      if (ref && cur?.ref === ref) return;
      stop();
      if (ref) cur = { ref, busy: false, last: 0, timers: deps.atSeconds.map((s) => setTimeout(() => void look(), s * 1000)) };
    }
  };
}
