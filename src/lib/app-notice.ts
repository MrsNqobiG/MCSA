import { mount, unmount } from 'svelte';
import AppNotice from './AppNotice.svelte';
import { checkThisPhone } from './offline-ready';
import { mayOffer, notNow } from './install-offer';
import { SYSTEM_RESILIENCE } from './system-resilience.js';

let bar: Record<string, unknown> | null = null;
const clear = () => { if (bar) void unmount(bar); bar = null; };
/** F24 (N82, N83): one bar at a time; the newest thing to say wins. */
export function tell(kind: 'update' | 'cleared' | 'install' | 'refused' | 'leaving' | 'battery') {
  if (kind === 'battery' && bar) return; // the one that is there matters more
  if (kind === 'install') {
    // F29 (ON-01): on Home, once a visit, never over something that matters more, never again for a while after a no
    const phone = document.querySelector('.phone'), home = () => phone?.getAttribute('data-screen') === 'home';
    if (!phone) return;
    if (!home()) { new MutationObserver((_, seen) => { if (home()) { seen.disconnect(); tell('install'); } }).observe(phone, { attributes: true, attributeFilter: ['data-screen'] }); return; }
    try { if (bar || !mayOffer() || sessionStorage.getItem('mcsa.offered')) return; sessionStorage.setItem('mcsa.offered', '1'); } catch { return; }
  }
  clear();
  bar = mount(AppNotice, { target: document.body, props: { kind, close: (went = false) => {
    clear();
    if (kind === 'cleared') try { localStorage.removeItem('mcsa.kept.v1'); } catch { /* storage may be blocked */ }
    if (kind === 'install' && !went) notNow();
    if (kind === 'refused') void import('./message-store').then((m) => m.toldRefused()).catch(() => {}); // F30: told once
    const main = document.querySelector('main'); // the button he pressed is gone: keep his place on the page
    if (main) { main.tabIndex = -1; main.focus({ preventScroll: true }); }
  } } });
}

/** F29 (ON-03): a first visit says on the landing what is being saved on the phone, and then what really was. */
export async function saving(line: HTMLElement) {
  const copy = SYSTEM_RESILIENCE.savingLine;
  const say = (words: string) => { if (line.textContent !== words) line.textContent = words; }; // said once, not every second
  let none = 0, partly = false;
  for (let i = 0; i < 120 && line.isConnected; i++) {
    const { state } = await checkThisPhone();
    if (state === 'unsupported') return say(''); // this browser keeps nothing: nothing to promise
    if (state === 'ready') return say(copy.ready);
    if ((partly = state === 'partly')) { say(copy.partly); await new Promise((ok) => setTimeout(ok, 1000)); continue; } // the rest may still be coming (F239)
    // the browser starts saving only after the whole page has loaded, which can take long on a slow line
    if (state === 'none' && document.readyState === 'complete') none++; else none = 0;
    say(none > 5 ? copy.none : copy.saving); // still looked at: a late start corrects it
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  if (line.isConnected && !partly) say('');
}
