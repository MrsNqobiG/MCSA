// Batch 08, part 3 (MS-18, MS-19, MS-24): the copy for staff notices and the pure "because you…" explanation for
// "Why am I seeing this?". Zero network calls, zero AI. Review 19 Dec 2026: the appeal, booking-thread,
// conversation-delete, notification-ask and lock-screen helpers were removed — their screens were dropped or no longer
// use them (the appeals pages now carry their own honest "not connected" copy).
import cfg from '../../config/messages-safety.v0.json';

/** @typedef {'crew_huddle' | 'booking' | 'fireside_reply'} WhySourceKey */

export const MESSAGES_NOTICES = cfg;

const ALLOWED_WHY_SOURCES = new Set(Object.keys(cfg.ms24.sources));

/**
 * MS-24: explain a notice strictly as "because you…" from his own actions or settings.
 * Never guesses his emotional or clinical state; an unknown source is said plainly, never dressed up as a known one.
 * @param {string | null | undefined} rawSource
 * @returns {{ source: WhySourceKey | 'unknown', explanation: string, guessesState: false }}
 */
export function buildWhySeeingExplanation(rawSource) {
  if (typeof rawSource !== 'string' || !ALLOWED_WHY_SOURCES.has(rawSource)) {
    return { source: 'unknown', explanation: cfg.ms24.unknownSource, guessesState: false };
  }
  const key = /** @type {WhySourceKey} */ (rawSource);
  const sources = /** @type {Record<WhySourceKey, string>} */ (cfg.ms24.sources);
  return { source: key, explanation: sources[key], guessesState: false };
}
