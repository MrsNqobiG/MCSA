// N4 / X-31: the PIN lock, once the app's code runs. static/theme-boot.js covers the page before anything is drawn; this puts the keypad on
// the cover, covers the page again when he comes back after a minute away, and opens it. Loaded only on a phone with a PIN.
import { mount, unmount } from 'svelte';
import { page } from '$app/state';
import { ONBOARDING_P2 } from './onboarding-part2.js';
import { PIN_STORAGE_KEY, readStoredPin, removeStoredPin } from './pin-lock.js';
import { cookieMan, whose } from './private-wipe.js';

const OPEN = 'mcsa.open.v1', LEFT = 'mcsa.left.v1', WAIT = ONBOARDING_P2.n4.relockAfterSeconds * 1000;
/** the same list as in static/theme-boot.js (tests/unit/pin-gate.test.ts holds them together) */
const NEVER = /^\/(help|worried|signin|recover|mfa|session-expired|goodbye)(\/|$)/;
const doc = () => document.documentElement;
export const isLocked = () => doc().hasAttribute('data-locked');

/** Whose PIN it is, as a tag and never a handle. Another man who signs in here is not asked for it: it goes, and his own things are his own. */
export const manHere = () => { const w = whose(); return cookieMan() || w.men?.[w.now] || ''; };
const notHis = () => { const r = /** @type {any} */ (readStoredPin()), now = manHere(); return !!(r?.who && now && r.who !== now); };

/** @type {Record<string, unknown> | undefined} */
let pad;
/** @type {HTMLElement | null} */
let was = null;
let top = 0;
async function cover() {
  const here = document.getElementById('locked-pin');
  if (!here || pad) return;
  const { default: PinPad } = await import('./PinPad.svelte');
  if (pad || !isLocked()) return;
  here.textContent = '';
  pad = mount(PinPad, { target: here, props: { onopen: open } });
}
export function open() {
  try { sessionStorage.setItem(OPEN, '1'); sessionStorage.removeItem(LEFT); document.cookie = 'mcsa_in=; path=/; max-age=0; secure; samesite=strict'; } catch { /* asked again on the next page */ }
  if (pad) void unmount(pad);
  pad = undefined;
  document.getElementById('locked')?.remove();
  if (!isLocked()) return;
  doc().removeAttribute('data-locked');
  scrollTo(0, top);
  const back = was?.isConnected ? was : document.querySelector('main');
  if (back && back !== was) back.tabIndex = -1;
  /** @type {HTMLElement | null} */ (back)?.focus({ preventScroll: true });
}
export function lock() {
  if (!readStoredPin()) return;
  was = /** @type {HTMLElement | null} */ (document.activeElement); top = scrollY;
  const w = /** @type {any} */ (window);
  // the PIN was set on this page, after theme-boot.js had looked: what it does is only there from the next page on
  if (!w.mcsaLock) { try { sessionStorage.removeItem(OPEN); } catch { /* it is asked for anyway */ } location.reload(); return; }
  w.mcsaLock();
  void cover().then(() => document.getElementById('locked-pin')?.querySelector('h1')?.focus());
}

let on = false;
export function watch() {
  if (on) return;
  on = true;
  if (notHis()) { removeStoredPin(); return open(); }
  $effect.root(() => { $effect(() => { doc().toggleAttribute('data-open', NEVER.test(page.url.pathname)); }); });
  if (isLocked()) void cover().catch(() => {
    const here = document.getElementById('locked-pin');
    if (here) here.textContent = 'MCSA is locked on this phone, and this page has not finished loading. Load the page again. Help is open.'; // ⟦COPY-UNREVIEWED⟧
  });
  const left = () => { try { if (!isLocked() && readStoredPin()) sessionStorage.setItem(LEFT, String(Date.now())); } catch { /* storage blocked */ } };
  const back = () => {
    if (isLocked() || !readStoredPin()) return;
    let since = 0; try { since = Number(sessionStorage.getItem(LEFT)); sessionStorage.removeItem(LEFT); } catch { /* storage blocked */ }
    if (since && Date.now() - since > WAIT) lock();
  };
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? left() : back()));
  window.addEventListener('pageshow', (e) => { if (e.persisted) back(); });
  // turned off, or this phone cleared, in another tab
  window.addEventListener('storage', (e) => { if ((e.key === null || e.key === PIN_STORAGE_KEY) && isLocked() && !readStoredPin()) location.replace('/'); });
}
