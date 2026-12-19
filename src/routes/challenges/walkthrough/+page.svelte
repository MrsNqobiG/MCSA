<!-- Batch 06 · MJ-32 Challenge walkthrough [D] (C36 Show-me-around style, Δ175).
     Offered when switching Man Power on, from Profile, and from MJ-29; NEVER on the help path. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MAJITA_P2 } from '$lib/majita-part2.js';

  const copy = MAJITA_P2.mj32;
  const stops = copy.stops;
  const from = $derived(page.url.searchParams.get('from') ?? '');
  const blocked = $derived(from === 'help' || from === 'crisis' || from === 'heavy-checkin');

  let idx = $state(0);
  const current = $derived(stops[idx] ?? stops[0]);
  const isLast = $derived(idx >= stops.length - 1);
</script>

<svelte:head><title>{copy.title} · Fireside challenges</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="wt" data-screen-code="MJ-32" data-blocked={blocked ? 'true' : 'false'}>
    {#if blocked}
      <h1>{copy.title}</h1>
      <section class="panel" role="status">
        <p>{copy.blockedNotice}</p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help card</a>
      </section>
    {:else}
      <div class="top-bar">
        <p class="lk-label">Stop {current.number} of {stops.length}</p>
        <a class="skip" href="/challenges/new" data-action="mj32.skip">Skip</a>
      </div>

      <article class="panel highlight" aria-live="polite" data-walkthrough-stop={current.number}>
        <p class="tag">{current.screen}</p>
        <h1>{current.heading}</h1>
        <p class="body">{current.line}</p>
        <a class="open-real" href={current.href}>Open {current.screen}</a>
      </article>

      <div class="acts">
        {#if isLast}
          <a class="lk-btn wide" href="/challenges/new" data-action="mj32.done">Go to challenges</a>
        {:else}
          <button type="button" class="lk-btn wide" data-action="mj32.next" onclick={() => (idx += 1)}>
            Next stop
          </button>
        {/if}

        {#if idx > 0}
          <button type="button" class="lk-btn ghost wide" data-action="mj32.back" onclick={() => (idx -= 1)}>
            Back
          </button>
        {/if}
      </div>
    {/if}
  </main>
</LookPage>

<style>
  .wt { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .skip { min-height: 48px; padding: 0 8px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(15px * var(--lk-a)); text-decoration: underline; }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .tag { margin: 0; font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.12em; text-transform: uppercase; color: var(--t-accent); }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .open-real { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
