<!-- ST-17 Dead-zone forecast (first drafted by Gemini, batch 09; recovered 24 Dec 2026, G58). Gemini's page had a switch that
     nothing read and said "Active on this phone". Nothing records sync times yet, so there is no switch here. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>When your signal drops · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="ST-17">
    <h1>When your signal drops</h1>
    <p class="lede">The app can't learn your signal times yet, so there is nothing to switch on.</p>
    <section class="panel" aria-labelledby="st17-later" data-not-built>
      <h2 id="st17-later">What it will do</h2>
      <p>Your phone will learn what time of day your signal usually drops, and save things just before.</p>
      <p>It will use only your phone's own sync times. No location. It will never leave the phone, and you'll be able to switch it off.</p>
    </section>
    <section class="panel" aria-labelledby="st17-now">
      <h2 id="st17-now">What works now</h2>
      <p>The help numbers are kept on this phone and need no signal.</p>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
      <a class="back" href="/welcome/ready">What else works without signal</a>
    </section>
    <p><a class="back" href="/settings/phone-mode">Back to Phone mode</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
