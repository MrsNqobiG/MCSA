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
  const tell = (kind: 'update' | 'cleared') => ready().then((m) => m.tell(kind)).catch(() => { bar = undefined; });
  onMount(() => {
    const sw = navigator.serviceWorker, KEPT = 'mcsa.kept.v1';
    if (!sw) return;
    let first = !sw.controller; // the first worker taking over is not an update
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
  onMount(() => {
    const apply = () => applyToDocument(load());
    apply();
    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === ACCESS_STORE) apply(); };
    addEventListener('storage', onStorage);
    addEventListener('mcsa:access', apply);
    return () => { removeEventListener('storage', onStorage); removeEventListener('mcsa:access', apply); };
  });
</script>

{@render children()}
