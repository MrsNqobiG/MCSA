<script lang="ts">
  import '../lib/generated/tokens.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import { version } from '$app/env';
  import { ACCESS_STORE, load, applyToDocument } from '$lib/access-prefs.js';
  let { children } = $props();

  // F24: a new version took over while this page was open (N82), or the help card this phone had kept is gone (N83).
  let bar: Promise<typeof import('$lib/app-notice')> | undefined;
  const ready = () => (bar ??= import('$lib/app-notice'));
  const tell = (kind: 'update' | 'cleared' | 'install' | 'refused') => ready().then((m) => m.tell(kind)).catch(() => { bar = undefined; });
  onMount(() => {
    const sw = navigator.serviceWorker, KEPT = 'mcsa.kept.v1';
    if (!sw) return;
    let first = !sw.controller; // the first worker taking over is not an update
    // F29: a first visit is told what is being saved (ON-03); a later one may be offered the home screen (ON-01)
    const line = document.querySelector<HTMLElement>('[data-saving]');
    if (first && line) ready().then((m) => m.saving(line)).catch(() => { bar = undefined; });
    if (!first && !matchMedia('(display-mode: standalone)').matches) {
      if (/iPhone|iPad|iPod/.test(navigator.userAgent)) void tell('install');
      else addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); void tell('install'); }, { once: true });
    }
    sw.addEventListener('controllerchange', async () => {
      // pages come from the network first, so this page is often the new version already: then there is nothing to say
      if (!first && !(await caches.has('mcsa-shell-' + version).catch(() => true))) void tell('update');
      first = false;
    });
    // the bar's own code is fetched while the old version's files are still there
    if (!first) sw.getRegistration().then((r) => r?.addEventListener('updatefound', () => { ready().catch(() => { bar = undefined; }); })).catch(() => {});
    // '1' the card was kept; '0' it has gone and he has not closed the bar yet, so he is told again on the next page
    caches.match('/help').then((card) => {
      if (!card && sw.controller) fetch('/help').catch(() => {}); // the worker saves it again as it passes
      const was = localStorage[KEPT];
      if (was === '0' || (!card && was)) { localStorage[KEPT] = '0'; void tell('cleared'); }
      else if (card) localStorage[KEPT] = '1';
    }).catch(() => {});
  });

  // L401: his accessibility settings (N31) take effect on every page, from this phone's storage only (addendum D4).
  // Another tab changing them updates this one; the settings screen dispatches 'mcsa:access' for this tab.
  // F27: the page's code runs now, so the last button he tapped before it did is tapped for him (static/theme-boot.js)
  const EARLY_MS = 10_000; // older than this, he has given up on it
  onMount(() => {
    const w = window as unknown as { mcsaEarly?: (e: Event) => void; mcsaTap?: { b: HTMLButtonElement; at: number; was: string | null; live: boolean } | null; mcsaAwake?: boolean };
    // a tap made while the code was starting is next in line and works by itself: then the older one is forgotten. A switch
    // that turned out to be set the other way than the page first showed is left as it is.
    setTimeout(() => {
      if (w.mcsaEarly) removeEventListener('click', w.mcsaEarly, true);
      const tap = w.mcsaTap; w.mcsaTap = null;
      if (tap && !tap.live && performance.now() - tap.at < EARLY_MS && tap.b.isConnected && tap.was === (tap.b.getAttribute('aria-checked') || tap.b.getAttribute('aria-pressed'))) tap.b.click();
    });
    w.mcsaAwake = true;
  });

  onMount(() => {
    const apply = () => applyToDocument(load());
    apply();
    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === ACCESS_STORE) apply(); };
    addEventListener('storage', onStorage);
    addEventListener('mcsa:access', apply);
    return () => { removeEventListener('storage', onStorage); removeEventListener('mcsa:access', apply); };
  });

  // F30: a block, mute, report (F30) or post (F32) that had no signal waits on this phone; it goes from whatever page he is on: when a page
  // opens, when signal or the app comes back, and three more times, further and further apart
  onMount(() => {
    let tries = 0, timer: ReturnType<typeof setTimeout> | undefined, last = -Infinity;
    const waits = () => { try { return localStorage.getItem('mcsa.later.v1') !== null; } catch { return false; } };
    const later = () => {
      if (document.visibilityState !== 'visible' || !waits() || performance.now() - last < 5000) return;
      last = performance.now(); clearTimeout(timer);
      void import('$lib/post-store').then((m) => m.sendAll(fetch)).catch(() => false).then((refused) => { if (refused) void tell('refused'); else if (waits() && tries < 3) timer = setTimeout(later, 60_000 * 5 ** tries++); });
    };
    const signal = () => { last = -Infinity; tries = 0; later(); };
    const soon = () => { tries = 0; clearTimeout(timer); timer = setTimeout(later, 60_000); }; // something new waits: a slow line gives no sign when it is better
    addEventListener('mcsa:later', soon);
    later(); addEventListener('online', signal); document.addEventListener('visibilitychange', later);
    return () => { clearTimeout(timer); removeEventListener('mcsa:later', soon); removeEventListener('online', signal); document.removeEventListener('visibilitychange', later); };
  });
</script>

{@render children()}
