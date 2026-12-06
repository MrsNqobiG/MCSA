<script lang="ts">
  import '../lib/generated/tokens.css';
  import '../app.css';
  import { onMount } from 'svelte';
  import { ACCESS_STORE, load, applyToDocument } from '$lib/access-prefs.js';
  let { children } = $props();

  // L909e: the crisis-card worker is registered by static/sw-register.js (classic, independent of hydration)

  // L401: his accessibility settings (N31) take effect on every page, from this phone's storage only (addendum D4).
  // Another tab changing them updates this one; the settings screen dispatches 'mcsa:access' for this tab.
  onMount(() => {
    // L917: the app is live (handlers attached): app.html's early-tap fallback for "I'm not safe" steps aside
    (window as unknown as { __mcsaLive?: boolean }).__mcsaLive = true;
    const apply = () => applyToDocument(load());
    apply();
    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === ACCESS_STORE) apply(); };
    addEventListener('storage', onStorage);
    addEventListener('mcsa:access', apply);
    return () => { removeEventListener('storage', onStorage); removeEventListener('mcsa:access', apply); };
  });
</script>

{@render children()}
