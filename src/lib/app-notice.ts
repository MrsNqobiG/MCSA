import { mount, unmount } from 'svelte';
import AppNotice from './AppNotice.svelte';
import { checkThisPhone } from './offline-ready';
import { mayOffer, notNow } from './install-offer';
import { pinOffered } from './pin-lock.js';
import { SYSTEM_RESILIENCE } from './system-resilience.js';
import { STILL_CLEARING } from './still-clearing.js';
import { owes } from './log-out-owed.js';

let bar: Record<string, unknown> | null = null;
const clear = () => { if (bar) void unmount(bar); bar = null; };
/** F24 (N82, N83): one bar at a time; the newest thing to say wins. */
export function tell(kind: 'update' | 'cleared' | 'install' | 'refused' | 'leaving' | 'battery' | 'pin' | 'back' | 'react' | 'reactLost' | 'pictureLost', who?: { handle: string; news: boolean }) {
  if ((kind === 'battery' || kind === 'pin' || kind === 'back') && bar) return; // the one that is there matters more
  if (kind === 'install') {
    // F29 (ON-01): on Home, once a visit, never over something that matters more, never again for a while after a no
    const phone = document.querySelector('.phone'), home = () => phone?.getAttribute('data-screen') === 'home';
    if (!phone) return;
    if (!home()) { new MutationObserver((_, seen) => { if (home()) { seen.disconnect(); tell('install'); } }).observe(phone, { attributes: true, attributeFilter: ['data-screen'] }); return; }
    try { if (bar || !mayOffer() || sessionStorage.getItem('mcsa.offered')) return; sessionStorage.setItem('mcsa.offered', '1'); } catch { return; }
  }
  clear();
  bar = mount(AppNotice, { target: document.body, props: { kind, who, close: (went = false) => {
    clear();
    if (kind === 'cleared') try { localStorage.removeItem('mcsa.kept.v1'); } catch { /* storage may be blocked */ }
    if (kind === 'install' && !went) notNow();
    if (kind === 'refused') void import('./message-store').then((m) => m.toldRefused()).catch(() => {}); // F30: told once
    const main = document.querySelector('main'); // the button he pressed is gone: keep his place on the page
    if (main) { main.tabIndex = -1; main.focus({ preventScroll: true }); }
  } } });
}

/** ON-20: "Lock MCSA with a PIN?", once in his life on this phone: on Home, signed in, never over something else, never with a PIN set. */
export async function offerPin() {
  const free = () => !bar && document.querySelector('.phone[data-screen="home"]:not([data-host="codes"], [data-host="join"])') && !document.querySelector('.phone :is([aria-modal="true"], [data-host-screen]), .mode-sheet') && !document.documentElement.hasAttribute('data-locked');
  if (!free() || !(await import('./offline-queue.js').then((q) => q.signedInHint())) || !free()) return;
  if (pinOffered()) tell('pin'); // it could not be written down: never ask, or he is asked every time
}

/**
 * ON-24: a man who was last here on another day is greeted once, on Home, and told if something is waiting. It never says how
 * long he was away and never counts. A man who joined today is not "back". With no signal it stays quiet: Home already says so.
 */
export async function welcomeBack() {
  const get = (path: string) => fetch(path, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null);
  const me = await get('/api/me');
  if (me?.signedIn !== true || !me.handle || !(Date.now() - Date.parse(me.joinedAt) > 86_400_000)) return;
  const n = await get('/api/notifications');
  if (!bar && document.querySelector('.phone[data-screen="home"]')) tell('back', { handle: me.handle, news: Boolean(n?.notifications?.some((x: { unread: boolean }) => x.unread)) });
}

/** L1118: the front page says that this phone is still finishing the last log-out, for as long as that is so and he is looking at it. */
export async function finishing(line: HTMLElement) {
  for (let i = 0; i < 120; i++) {
    await new Promise((ok) => setTimeout(ok, 1000)); // most are over within the first second: then there is nothing to say
    if (!line.isConnected || !owes('w')) break;
    if (line.textContent !== STILL_CLEARING) line.textContent = STILL_CLEARING;
  }
  if (line.textContent === STILL_CLEARING) line.textContent = '';
}

/** F29 (ON-03): a first visit says on the landing what is being saved on the phone, and then what really was. */
export async function saving(line: HTMLElement) {
  const copy = SYSTEM_RESILIENCE.savingLine;
  const say = (words: string) => { if (line.textContent !== words) line.textContent = words; }; // said once, not every second
  let none = 0, had = 0, still = 0;
  for (let i = 0; i < 120 && line.isConnected; i++) {
    const { state, parts } = await checkThisPhone();
    if (state === 'unsupported') return say(''); // this browser keeps nothing: nothing to promise
    if (state === 'ready') return say(copy.ready);
    // G78: help is saved first and the rest follows while he looks, so this is "saving" until nothing new has come for a minute
    const now = parts.filter((p) => p.saved).length;
    still = state === 'partly' && now === had ? still + 1 : 0;
    had = now;
    if (still > 60) return say(copy.partly);
    // the browser starts saving only after the whole page has loaded, which can take long on a slow line
    if (state === 'none' && document.readyState === 'complete') none++; else none = 0;
    say(none > 5 ? copy.none : copy.saving); // still looked at: a late start corrects it
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  if (line.isConnected) say(had ? copy.partly : '');
}
