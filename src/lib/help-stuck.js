import { keptHelpAges } from './offline-queue.js';
import { bucketFor } from './help-queue-age.js';
import { deviceClassOf } from './device-class.js';

/**
 * O6 (supervisor's offline list: "an alert when queued help requests stop draining; counts and ages only, never
 * content"): a help request still kept on this phone, older than the first age bucket, tells the server so in one
 * content-free beacon (event, bucket, device class: no handle, no ref, no time), ONCE per kept item per bucket, so a
 * flush on every 'online' never becomes a stream (CLAUDE.md §9). The server's help_queue_stuck detector pages staff.
 * A beacon that cannot be sent is tried again at a later call. It also speaks for a phone whose sign-in has ended:
 * that request cannot go until he signs in, so it is the likeliest one to be stuck.
 * Best-effort, never awaited on the help path: its failure changes nothing on his screen or in what is sent.
 */
/** @type {Set<string>} */
const said = new Set();
export async function reportStuck() {
  const kept = await keptHelpAges().catch(() => []);
  for (const k of kept) {
    const ageBucket = bucketFor(k.ageSeconds);
    const what = `${k.id}:${ageBucket}`;
    if (!ageBucket || said.has(what)) continue;
    said.add(what);
    fetch('/api/telemetry/net', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: 'help_queue_stuck', deviceClass: deviceClassOf(navigator.userAgent), ageBucket }), keepalive: true })
      .then((res) => { if (!res.ok) said.delete(what); }, () => { said.delete(what); });
  }
}
