<!-- N84 Maintenance (Gemini batch 20, reviewed 19 Dec 2026). Plain: HelpLink first, outside main; no kit, no kasi voice.
     F444: the times an admin typed in on /admin/maintenance; it says so when none is planned, and when we could not look. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import WorkNote from '$lib/look/WorkNote.svelte';
  import { SYSTEM_RESILIENCE } from '$lib/system-resilience.js';

  const copy = SYSTEM_RESILIENCE.maintenance;
</script>

<svelte:head><title>Maintenance · Men's Conference SA</title></svelte:head>

<HelpLink />
<main class="plain" data-plain="" data-screen-code="N84">
  <h1>{copy.title}</h1>
  <WorkNote full />
  <p>{copy.helpLine}</p>
  <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
  <p><a class="back" href="/">Back to the start</a></p>
</main>

<style>
  .plain { max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; font-family: system-ui, -apple-system, sans-serif; color: var(--ink); background: var(--paper); display: flex; flex-direction: column; gap: 12px; }
  h1 { margin: 8px 0 0; font-size: calc(24px * var(--access-text, 1)); line-height: 1.2; }
  p { margin: 0; font-size: calc(16px * var(--access-text, 1)); line-height: 1.5; }
  .help-out a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--ink); font-weight: 700; text-decoration: underline; }
</style>
