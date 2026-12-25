import { ONBOARDING_CONFIG } from './onboarding.js';

/** F29 (ON-01): "Not now" is kept on this phone, as a date and nothing else, so he is not asked again for a while. */
const KEY = 'mcsa.install.v1';
export const notNow = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked: he may be asked again */ } };
export function mayOffer(now = Date.now()): boolean {
  try { const at = Number(localStorage.getItem(KEY)); return !(at > 0 && at <= now && now - at < ONBOARDING_CONFIG.on01.offerAgainDays * 86_400_000); } catch { return false; } // cannot remember a "no": never ask
}
