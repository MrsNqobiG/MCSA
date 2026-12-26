<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ST-03 Low battery (first drafted by Gemini, batch 09; recovered 22 Dec 2026, G36). Reads the real battery where the
     browser shares it (on the phone only) and switches through the app's real phone mode. It never switches by itself.
     F44: a low battery is offered this page from any screen but help (battery.ts whenLow, AppNotice). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MODES } from '$lib/phone-mode.js';
  import { look, mixed, chooseMode } from '$lib/look/mode.svelte.js';
  import { readBattery, isLow, type Battery } from '$lib/battery';

  let battery = $state<Battery | null | undefined>(undefined); // undefined: still asking
  let said = $state('');
  const saver = MODES.find((m) => m.id === 'saver');
  onMount(async () => { battery = await readBattery(); });
</script>

<svelte:head><title>Low battery · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="battery lk-open" data-screen-code="ST-03" data-mode={look.mode}>
    <h1>{battery && isLow(battery) ? "Battery's low" : 'Low battery'}</h1>
    <p class="lede" role="status">
      {#if battery === undefined}Checking your battery…
      {:else if battery === null}This browser doesn't share your battery level. You can still switch.
      {:else}Your battery is at {battery.percent}%{battery.charging ? ' and charging' : ''}.{/if}
    </p>
    <section class="panel" aria-labelledby="st03-saver">
      <h2 id="st03-saver">Battery saver</h2>
      <p>{saver?.gets} {saver?.tradeOff}</p>
      {#if mixed()}<p>Your own changes to your mode go.</p>{/if}
      {#if look.mode === 'saver' && !mixed()}<p><strong>Battery saver is on.</strong></p>
      {:else}<button type="button" class="lk-btn wide" data-action="st03.switch" disabled={battery === undefined} onclick={() => (said = chooseMode('saver'))}>Switch to Battery saver</button>{/if}
      <p class="said" role="status" aria-live="polite">{said}</p>
    </section>
    <p class="small">MCSA never switches by itself, and your battery level is never sent. Help works in every mode.</p>
    <p><a class="back" href="/settings/phone-mode">Back to Phone mode</a></p>
  </main>
</LookPage>

<style>
  .battery { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
