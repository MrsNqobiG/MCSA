// N6 signed out and ON-26 first visit with no signal (Gemini batch 04 part 3, reviewed 19 Dec 2026): pure helpers.
import cfg from '../../config/onboarding-part2.v0.json';
import { validateReturnTarget } from './onboarding.js';

/**
 * @typedef {'expired' | 'elsewhere' | 'ended'} SessionExpiredReason
 * @typedef {'card_saved' | 'card_not_saved'} FirstVisitOfflineState
 */

/**
 * Resolve N6 session-expired reason cleanly.
 * @param {string | null | undefined} raw
 * @returns {{ reason: SessionExpiredReason, message: string }}
 */
export function resolveSessionExpiredReason(raw) {
  if (raw === 'elsewhere') {
    return { reason: 'elsewhere', message: cfg.n6.elsewhereReason };
  }
  // F123: what the phone can honestly say when it only knows that he WAS signed in and the server now says no
  if (raw === 'ended') return { reason: 'ended', message: cfg.n6.endedReason };
  return { reason: 'expired', message: cfg.n6.expiredReason };
}

/**
 * Build a safe `/signin` return URL for N6 without allowing open redirects (ASVS V5.1.5).
 * @param {unknown} rawNext
 * @returns {string}
 */
export function buildSignInReturnHref(rawNext) {
  const safe = validateReturnTarget(rawNext, '/?screen=home');
  return `/signin?next=${encodeURIComponent(safe)}`;
}

/**
 * Resolve ON-26 first-visit offline card availability state.
 * @param {string | null | undefined} raw
 * @returns {FirstVisitOfflineState}
 */
export function resolveFirstVisitOfflineState(raw) {
  return raw === 'missing' ? 'card_not_saved' : 'card_saved';
}
