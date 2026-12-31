import { keptHelpAges } from './offline-queue.js';
import { saidNo } from './said-no.js';
import { bucketFor, untilNextBucket } from './help-queue-age.js';
import { deviceClassOf } from './device-class.js';

/**
 * O6 (supervisor's offline list: "an alert when queued help requests stop draining; counts and ages only, never
 * content"): a help request still kept on this phone, older than the first age bucket, tells the server so in one
 * content-free beacon (event, bucket, device class: no handle, no ref, no time). Each kept item says each bucket once
 * while this page is open, so a flush on every 'online' never becomes a stream (CLAUDE.md §9); opening the app again may
 * say it again. While something is kept, one timer on the phone wakes this at the next age step. No network until then.
 * The server's help_queue_stuck detector opens an incident on the monitor. It calls or messages nobody: a person sees it
 * only by looking at the monitor. A beacon we did not take is said again at a later call. It also speaks for a phone whose
 * sign-in has ended: that request cannot go until he signs in, so it is the likeliest one to be stuck.
 * Only the app's own page ('/') loads this: on /help/write and every other page nothing is tried again or reported until he is back on it.
 * Best-effort, never awaited on the help path: its failure changes nothing on his screen or in what is sent.
 */
/** By the request's own reference (it never leaves the phone): a store's numbers start again when it is emptied. @type {Set<string>} */
const said = new Set();
/** How old each was at the last look. An age never goes back: where the clock was changed it is not known, and it is counted from here on
 *  as just stuck, so each step comes once and the reports move on. @type {Map<string, { at: number, age: number }>} */
const seen = new Map();
/** @param {{ ref: string, ageSeconds: number | null }[]} kept */
function aged(kept) {
  const now = performance.now();
  for (const ref of seen.keys()) if (!kept.some((k) => k.ref === ref)) seen.delete(ref);
  return kept.map(({ ref, ageSeconds }) => {
    const s = seen.get(ref), counted = s ? s.age + (now - s.at) / 1000 : 0;
    const age = Math.max(ageSeconds ?? (s ? 0 : 300), counted);
    seen.set(ref, { at: now, age });
    return { ref, ageSeconds: age };
  });
}
/** @type {ReturnType<typeof setTimeout> | undefined} */
let wake;
/** Tries to send what is kept; set by the page. @type {(() => Promise<unknown>) | undefined} */
let trySend;
/** @param {() => Promise<unknown>} send */
export const sendWith = (send) => { trySend = send; };
const TRY_MS = 30_000;
const READ_AGAIN = 5;
/** looks in a row at the phone's queue that failed */
let missed = 0;
/** An age step has come: one more try to send it (config/crisis-retry.v0.json), and only what is still kept then is reported. */
async function step() {
  wake = undefined; // it has fired: nothing is set now
  if (trySend) await Promise.race([Promise.resolve().then(trySend).catch(() => {}), new Promise((ok) => setTimeout(ok, TRY_MS))]);
  await reportStuck();
}
/** Something was just kept: only set the clock for its first age step. It is about to be sent, so nothing is said yet. */
export const watchKept = () => look(true);
/** @param {boolean} some whether something is kept, as far as this page knows */
async function look(some) {
  const read = await keptHelpAges().then((all) => all.filter((k) => !saidNo(k.ref)), () => null); // one he said no to waits for nobody
  if (!read) {
    // the phone could not say: nothing is forgotten. A clock that is set stays; without one, look again shortly, a few times
    if (some && wake === undefined && missed < READ_AGAIN) { missed += 1; wake = setTimeout(() => void step(), TRY_MS * missed); }
    return [];
  }
  missed = 0;
  const kept = aged(read);
  clearTimeout(wake); wake = undefined;
  const next = Math.min(...kept.map((k) => untilNextBucket(k.ageSeconds)));
  // up to a minute late, at random: the moment it is reported then does not give away the moment he pressed
  if (Number.isFinite(next)) wake = setTimeout(() => void step(), next * 1000 + 1000 + Math.random() * 60_000);
  return kept;
}
export async function reportStuck() {
  const kept = await look(seen.size > 0);
  for (const k of kept) {
    const ageBucket = bucketFor(k.ageSeconds);
    const what = `${k.ref}:${ageBucket}`;
    if (!ageBucket || said.has(what)) continue;
    said.add(what);
    void tell(ageBucket).catch(() => false).then((taken) => { if (!taken) said.delete(what); });
  }
}

/** @param {string} ageBucket @returns {Promise<boolean>} our server stored it */
async function tell(ageBucket) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetch('/api/telemetry/net', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: 'help_queue_stuck', deviceClass: deviceClassOf(navigator.userAgent), ageBucket }), keepalive: true, signal: ctrl.signal });
    const json = await res.json();
    return json.ok === true && !json.dropped; // many phones can share one address, so a dropped one is not his fault
  } finally { clearTimeout(t); }
}
