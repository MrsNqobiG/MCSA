<!-- ST-17 Dead-zone forecast [D] (first drafted by Gemini, batch 09; built L1128). Off until he switches it on. What it learns stays on this phone. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import SwitchRow from '$lib/components/SwitchRow.svelte';
  import { readDays, switchDeadZone, noteSignal, enough, dropHours, inWords } from '$lib/dead-zone.js';
  import { readParts } from '$lib/phone-mode.js';

  let days = $state<Record<string, string> | null>(null), ready = $state(false), always = $state(false), said = $state(''), failed = $state('');
  const usual = $derived(days ? dropHours(days) : []);
  onMount(() => { days = readDays(); always = readParts().ahead; ready = true; });

  function flip() {
    if (!ready) return;
    const on = days === null;
    said = failed = '';
    if (!switchDeadZone(on)) { failed = "This phone didn't keep that. Nothing changed."; days = readDays(); return; }
    if (on) noteSignal(navigator.onLine);
    days = readDays();
    said = on ? 'On. Your phone starts learning now.' : 'Off. What your phone learned is deleted.';
  }
</script>

<svelte:head><title>When your signal drops · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack lk-open" data-screen-code="ST-17">
    <h1>When your signal drops</h1>
    <p class="lede">Your phone learns what time of day your signal usually drops, and saves things just before.</p>

    <SwitchRow id="dead-zone" label="Learn my signal times" detail="Only on this phone. No location. Nothing is sent." on={days !== null} saving={false} locked={!ready} {flip} />
    <p class="said" role="status">{said}</p>
    {#if failed}<p class="said" role="alert">{failed}</p>{/if}

    {#if days}
      <section class="panel" aria-labelledby="st17-learned">
        <h2 id="st17-learned">What it has learned</h2>
        {#if usual.length}<p data-usual>Your signal usually drops {usual.length === 24 ? 'at' : 'from'} <strong>{inWords(usual)}</strong>.</p>
        {:else if enough(days)}<p data-usual>No usual time so far. It keeps learning.</p>
        {:else}<p data-usual>Not enough yet. It needs a few days with MCSA open at the same time of day.</p>{/if}
        <p class="small">It keeps the last two weeks. Logging out, or switching this off, deletes it.</p>
      </section>
    {/if}

    <section class="panel" aria-labelledby="st17-saves">
      <h2 id="st17-saves">What it saves</h2>
      {#if always}<p>The calm tools. Your phone mode already saves them all the time, so this only shows you the hours.</p>
      {:else}<p>The calm tools, in the hour before. MCSA has to be open then: a phone won't let it save while it's closed.</p>{/if}
      <p>The help numbers are always on this phone and need no signal.</p>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
      <a class="back" href="/welcome/ready">What else works without signal</a>
    </section>
    <p><a class="back" href="/settings/phone-mode">Back to Phone mode</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p, .said { margin: 0; }
  .said:empty { display: none; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .small { color: var(--t-muted); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
