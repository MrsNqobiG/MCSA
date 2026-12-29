// §1 First visit (ON-01, ON-30): pure onboarding flow logic (Gemini batch 03 part 2, reviewed 19 Dec).
// No side effects, no network calls, no storage. Never infers a condition about him.
import onboardingCfg from '../../config/onboarding.v0.json';

/**
 * @typedef {'installed' | 'offline' | 'ios' | 'promptable' | 'manual'} InstallSurfaceState
 */

/** Opened from the home screen? Older iPhones only say so in their own way. */
export const onHomeScreen = () => matchMedia('(display-mode: standalone)').matches || /** @type {any} */ (navigator).standalone === true;

const FORBIDDEN_TOUR_ORIGINS = new Set(['heavy-checkin', 'help', 'care-thread']);

/**
 * Which ON-01 install state should render. Installed wins, then no signal, then iPhone (no browser prompt there),
 * then a real browser prompt, else the manual steps.
 * @param {{
 *   isInstalled?: boolean,
 *   isOffline?: boolean,
 *   isIos?: boolean,
 *   hasInstallPrompt?: boolean
 * }} env
 * @returns {InstallSurfaceState}
 */
export function resolveInstallSurface({
  isInstalled = false,
  isOffline = false,
  isIos = false,
  hasInstallPrompt = false
} = {}) {
  if (isInstalled) return 'installed';
  if (isOffline) return 'offline';
  if (isIos) return 'ios';
  if (hasInstallPrompt) return 'promptable';
  return 'manual';
}

/**
 * ON-30 Show me around: not offered to moderators (they have their own runbook), and never offered after a heavy
 * check-in, on the help path or in a care thread, so nothing stands between him and help.
 * @param {{ role?: string | null, from?: string | null }} ctx
 * @returns {{ allowed: boolean, reason: 'ok' | 'moderator_no_tour' | 'protected_context' }}
 */
export function canOfferTour({ role = 'member', from = '' } = {}) {
  if (role === 'moderator' || role === 'room_moderator') {
    return { allowed: false, reason: 'moderator_no_tour' };
  }
  if (from && FORBIDDEN_TOUR_ORIGINS.has(from)) {
    return { allowed: false, reason: 'protected_context' };
  }
  return { allowed: true, reason: 'ok' };
}

/**
 * Clamp a 1-based stop number for ON-30 single-stop replay (?stop=N).
 * @param {unknown} rawStop
 * @returns {number | null} 0-based index, or null when no valid stop requested
 */
export function resolveTourStopIndex(rawStop) {
  if (rawStop === null || rawStop === undefined || rawStop === '') return null;
  const n = Number(rawStop);
  const total = onboardingCfg.on30.stops.length;
  if (!Number.isInteger(n) || n < 1 || n > total) return null;
  return n - 1;
}
