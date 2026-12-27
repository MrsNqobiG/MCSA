import { mount } from 'svelte';
import { ONBOARDING_CONFIG } from './onboarding.js';
import TourStrip from './TourStrip.svelte';

/**
 * ON-30 "Show me around" (L1110): each stop is a small card on the real screen. Which stop he is at lives in this tab only and
 * goes when he closes it, finishes, skips, logs out or needs help. Nothing is sent or counted.
 */
const KEY = 'mcsa.tour.v1', stops = ONBOARDING_CONFIG.on30.stops;
export type At = { stop: number; only: boolean };

export function where(): At | null {
  try {
    const [n, only] = (sessionStorage.getItem(KEY) ?? '').split(' ');
    const stop = Number(n) - 1;
    return n && stops[stop] ? { stop, only: only === 'only' } : null;
  } catch { return null; }
}
export function end() { try { sessionStorage.removeItem(KEY); } catch { /* storage is blocked: there was no tour */ } }
/** true: written down, and its real screen may open. false: this browser keeps nothing, so there can be no tour. */
export function at(stop: number, only = false) { try { sessionStorage.setItem(KEY, `${stop + 1}${only ? ' only' : ''}`); return true; } catch { return false; } }

/** Called by the layout when a page opens with a tour under way. */
export function show() {
  if (/\/help\/?$/.test(document.referrer.split('?')[0]!)) return end(); // he went for help: the tour is over
  if (where() && !document.querySelector('.tour-strip')) mount(TourStrip, { target: document.body });
}
