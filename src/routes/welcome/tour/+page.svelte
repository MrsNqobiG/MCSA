<!-- G119 (docs/design/fire-2026-12-25; operator, 26 Dec: "Please use your discernment ... what to keep a card on"): each step is one slide, so it keeps its card -->
<!-- ON-30 Show me around (Gemini batch 03, reviewed 19 Dec 2026). Equal-size "Show me around" and "I'll look around
     myself"; five stops he moves through himself (no timers), each with a link to the real screen; ?stop=N shows one
     stop. Not offered to moderators, or after a heavy check-in, on the help path or in a care thread. ?role= only picks
     which words show: it is not access control. Nothing stored. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/ReadAloud.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';
  import { canOfferTour, resolveTourStopIndex } from '$lib/welcome-flow.js';

  const copy = ONBOARDING_CONFIG.on30;
  const stops = copy.stops;

  const role = $derived(page.url.searchParams.get('role') ?? 'member');
  const from = $derived(page.url.searchParams.get('from') ?? '');
  const singleStopIdx = $derived(resolveTourStopIndex(page.url.searchParams.get('stop')));
  const gate = $derived(canOfferTour({ role, from }));

  // F22: the stop he is at is in the address (?at=2), so Back from the real screen brings him to the same stop
  const at = $derived(resolveTourStopIndex(page.url.searchParams.get('at')));
  const mode = $derived(at === null ? 'offer' : 'running');
  const stopIdx = $derived(at ?? 0);
  let head = $state<HTMLElement>();
  async function step(to: number) { await goto(`/welcome/tour?at=${to + 1}`, { replace: true, reset: false }); await tick(); head?.focus(); }

  const effectiveMode = $derived(singleStopIdx !== null ? 'running' : mode);
  const currentIdx = $derived(singleStopIdx !== null ? singleStopIdx : stopIdx);
  const currentStop = $derived(stops[currentIdx] ?? stops[0]);
  const isLast = $derived(singleStopIdx !== null || currentIdx >= stops.length - 1);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="tour lk-open" data-screen-code="ON-30" data-tour-allowed={gate.allowed ? 'true' : 'false'}>
    {#if !gate.allowed}
      <h1>{copy.title}</h1>
      <section class="panel" role="status">
        <p>{gate.reason === 'moderator_no_tour' ? copy.moderatorNotice : copy.suppressedNotice}</p>
        <a
          class="lk-btn wide"
          href={gate.reason === 'moderator_no_tour' ? '/moderate' : '/help'}
          data-sveltekit-reload
        >
          {gate.reason === 'moderator_no_tour' ? 'Open moderator desk' : 'Open the help card'}
        </a>
      </section>
    {:else if effectiveMode === 'offer'}
      <p class="lk-label">Optional walkthrough</p>
      <h1>{copy.offerHeading}</h1>
      <p class="lede">{copy.offerBody}</p>

      <div class="acts">
        <button
          type="button"
          class="lk-btn wide"
          data-action="on30.start"
          onclick={() => step(0)}
        >
          {copy.startLabel}
        </button>
        <a
          class="lk-btn ghost wide"
          href="/?screen=home" data-sveltekit-reload
          data-action="on30.self"
         
        >
          {copy.selfLabel}
        </a>
      </div>
    {:else}
      <div class="top-bar">
        <p class="lk-label">Stop {currentStop.number} of {stops.length}</p>
        <a class="skip" href="/?screen=home" data-sveltekit-reload data-action="on30.skip">{copy.skipLabel}</a>
      </div>

      <article class="panel" data-tour-stop={currentStop.number}>
        <p class="screen-tag">{currentStop.screen}</p>
        <h1 bind:this={head} tabindex="-1">{currentStop.heading}</h1>
        <p class="body">{currentStop.line}</p>
        <a class="open-real" href={currentStop.href} data-sveltekit-reload>Open {currentStop.screen}</a>
      </article>

      <div class="acts">
        {#if isLast}
          <a class="lk-btn wide" href="/?screen=home" data-sveltekit-reload data-action="on30.done">
            {copy.doneLabel}
          </a>
        {:else}
          <button
            type="button"
            class="lk-btn wide"
            data-action="on30.next"
            onclick={() => step(stopIdx + 1)}
          >
            {copy.nextLabel}
          </button>
        {/if}

        {#if singleStopIdx === null && currentIdx > 0}
          <button type="button" class="lk-btn ghost wide" data-action="on30.back" onclick={() => step(stopIdx - 1)}>{copy.backLabel}</button>
        {/if}
        {#key currentIdx}<ReadAloud lines={[currentStop.screen, currentStop.heading, currentStop.line]} label="Read aloud"/>{/key}
      </div>
    {/if}
  </main>
</LookPage>

<style>
  .tour { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .skip { min-height: 48px; padding: 0 8px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(15px * var(--lk-a)); text-decoration: underline; }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .screen-tag { margin: 0; font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.55; color: var(--t-text); }
  .open-real { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .tour :is(h1, .lk-label, .lk-btn, .skip) { overflow-wrap: anywhere; min-width: 0; }
</style>
