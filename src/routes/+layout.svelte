<script lang="ts">
  import '../lib/generated/tokens.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import { ACCESS_STORE, load, applyToDocument } from '$lib/access-prefs.js';
  let { children } = $props();

  // L909d (L909b gate, crisis-safety BLOCKER): Kit 3 registers the worker as an ES MODULE ({ type: 'module' }, forced);
  // older browsers that support service workers but not module workers (e.g. Firefox before 147) would then never get
  // the offline crisis card. Kit's registration is off (vite.config.ts serviceWorker.register: false); the worker is
  // registered here as a CLASSIC script, after load, as Kit 2 did. The built worker has no import/export (unit-tested).
  onMount(() => {
    if (!('serviceWorker' in navigator)) return;
    const reg = () => { navigator.serviceWorker.register('/service-worker.js').catch(() => { /* the server path still serves /help */ }); };
    if (document.readyState === 'complete') reg(); else addEventListener('load', reg, { once: true });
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
