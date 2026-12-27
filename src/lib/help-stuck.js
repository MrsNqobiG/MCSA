import { keptHelpAges } from './offline-queue.js';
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
 * Best-effort, never awaited on the help path: its failure changes nothing on his screen or in what is sent.
 */
/** @type {Set<string>} */
const said = new Set();
/** @type {ReturnType<typeof setTimeout> | undefined} */
let wake;
/** Something was just kept: only set the clock for its first age step. It is about to be sent, so nothing is said yet. */
export async function watchKept() {
  const kept = await keptHelpAges().catch(() => []);
  clearTimeout(wake);
  const next = Math.min(...kept.map((k) => untilNextBucket(k.ageSeconds)));
  if (Number.isFinite(next)) wake = setTimeout(() => void reportStuck(), next * 1000 + 1000);
  return kept;
}
export async function reportStuck() {
  const kept = await watchKept();
  for (const k of kept) {
    const ageBucket = bucketFor(k.ageSeconds);
    const what = `${k.id}:${ageBucket}`;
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
