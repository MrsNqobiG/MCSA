/**
 * O6: how long a help request has been kept on the phone, in coarse buckets only — shared by the page (which reports a
 * stuck one) and the server (which accepts only these labels). A bucket, never a time: the analytics store never holds
 * when he tapped. Thresholds are net-health settings (tuned for recall: config/monitor.v0.json's note); changing them
 * is a human edit recorded in BUILD_LEDGER.md.
 */
export const AGE_BUCKETS = /** @type {const} */ ([
  { label: '5m', seconds: 300 },
  { label: '30m', seconds: 1800 },
  { label: '2h', seconds: 7200 },
  { label: '1d', seconds: 86400 }
]);

/** @typedef {typeof AGE_BUCKETS[number]['label']} AgeBucket */

/**
 * The largest bucket this age has passed, or null while it is younger than the first (not "stuck" yet).
 * @param {number} ageSeconds
 * @returns {AgeBucket | null}
 */
export function bucketFor(ageSeconds) {
  if (!Number.isFinite(ageSeconds)) return null;
  /** @type {AgeBucket | null} */
  let out = null;
  for (const b of AGE_BUCKETS) if (ageSeconds >= b.seconds) out = b.label;
  return out;
}

/**
 * Seconds until this age passes its next bucket; Infinity after the last one, or when the age is not a number.
 * @param {number} ageSeconds
 */
export function untilNextBucket(ageSeconds) {
  const next = AGE_BUCKETS.find((b) => b.seconds > ageSeconds);
  return next ? next.seconds - ageSeconds : Infinity;
}
