<!-- ON-30 Show me around (Gemini batch 03, reviewed 19 Dec 2026; L1110: the stops now sit on the real screens, src/lib/TourStrip.svelte).
     "Show me around" and "I'll look around myself" are the same size. He moves himself, no timers; or he picks one stop. Not for
     moderators, or after a heavy check-in, on the help path or in a care thread. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';
  import { canOfferTour } from '$lib/welcome-flow.js';
  import { at, where, type At } from '$lib/tour';

  const copy = ONBOARDING_CONFIG.on30, stops = copy.stops;
  let role = $state('member'), going = $state<At | null>(null), blocked = $state(false);
  const gate = $derived(canOfferTour({ role, from: page.url.searchParams.get('from') ?? '' }));
  onMount(() => {
    going = where();
    void fetch('/api/me', { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).then((me) => { if (me?.role) role = me.role; }).catch(() => {}); // no answer: only the words of a member's tour
  });
  function start(stop: number, only = false) { if (at(stop, only)) location.assign(stops[stop]!.href); else blocked = true; }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="tour lk-open" data-screen-code="ON-30" data-tour-allowed={gate.allowed ? 'true' : 'false'}>
    {#if !gate.allowed}
      <h1>{copy.title}</h1>
      <p role="status">{gate.reason === 'moderator_no_tour' ? copy.moderatorNotice : copy.suppressedNotice}</p>
      <a class="lk-btn wide" href={gate.reason === 'moderator_no_tour' ? '/moderate' : '/help'} data-sveltekit-reload>{gate.reason === 'moderator_no_tour' ? 'Open moderator desk' : 'Open the help card'}</a>
    {:else}
      <h1>{copy.offerHeading}</h1>
      <p class="lede">{copy.offerBody}</p>
      <div class="acts">
        {#if going && !going.only && going.stop > 0}<button type="button" class="lk-btn wide" data-action="on30.carryOn" onclick={() => start(going!.stop)}>Carry on at stop {going.stop + 1}</button>{/if}
        <button type="button" class="lk-btn wide" class:ghost={going && !going.only && going.stop > 0} data-action="on30.start" onclick={() => start(0)}>{copy.startLabel}</button>
        <a class="lk-btn ghost wide" href="/?screen=home" data-sveltekit-reload data-action="on30.self">{copy.selfLabel}</a>
      </div>
      {#if blocked}<p role="alert">Your browser does not let MCSA keep your place, so the tour can't run here. Look around as you like.</p>{/if}
      <h2>{copy.oneHeading}</h2>
      <ul>
        {#each stops as s, i (s.number)}
          <li><button type="button" data-action="on30.one" onclick={() => start(i, true)}><span>{s.heading}</span><span class="on">{s.screen}</span></button></li>
        {/each}
      </ul>
      <ReadAloud lines={[copy.offerHeading, copy.offerBody, ...stops.map((s) => `${s.heading}. ${s.line}`)]} label="Read aloud"/>
    {/if}
  </main>
</LookPage>

<style>
  .tour { display: flex; flex-direction: column; gap: var(--rel-md); }
  .acts { display: grid; grid-auto-rows: 1fr; gap: var(--rel-xs); } /* equal rows: the two choices weigh the same */
  .acts > * { height: 100%; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { border-top: 1px solid var(--lk-hair); }
  li button { width: 100%; min-height: 56px; padding: 10px 0; display: flex; flex-direction: column; gap: 2px; border: 0; background: none; color: var(--t-text); font: inherit; font-size: calc(16px * var(--lk-a)); text-align: left; cursor: pointer; }
  li .on { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .tour :is(h1, h2, .lk-btn, li span) { overflow-wrap: anywhere; min-width: 0; }
</style>
