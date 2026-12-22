import { mount, unmount } from 'svelte';
import AppNotice from './AppNotice.svelte';

let bar: Record<string, unknown> | null = null;
const clear = () => { if (bar) void unmount(bar); bar = null; };
/** F24 (N82, N83): one bar at a time; the newest thing to say wins. */
export function tell(kind: 'update' | 'cleared') {
  clear();
  bar = mount(AppNotice, { target: document.body, props: { kind, close: () => {
    clear();
    if (kind === 'cleared') try { localStorage.removeItem('mcsa.kept.v1'); } catch { /* storage may be blocked */ }
    const main = document.querySelector('main'); // the button he pressed is gone: keep his place on the page
    if (main) { main.tabIndex = -1; main.focus({ preventScroll: true }); }
  } } });
}
