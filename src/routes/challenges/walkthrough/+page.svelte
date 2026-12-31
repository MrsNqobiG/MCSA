<!-- MJ-32 Challenge walkthrough. F9 (22 Dec 2026). Four stops, one line each, with the real screen a tap away. Offered when he switches
     Man Power on and from "How scoring works"; nothing on the help path links here. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MAN_POWER } from '$lib/challenges-client';

  const stops = MAN_POWER.challenge.walk;
  let i = $state(0), head = $state<HTMLElement>();
  const stop = $derived(stops[i]);
  function go(n: number) { i = n; head?.focus(); }
</script>

<svelte:head><title>How challenges work · Men's Conference SA</title><meta name="description" content="How Fireside challenges work, in four short stops: two Firesides, seven days and one story." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9" data-screen-code="MJ-32" data-stop={i + 1}>
    <p class="small">Stop {i + 1} of {stops.length}</p>
    <h1 tabindex="-1" bind:this={head}>{stop.heading}</h1>
    <section class="panel"><p>{stop.line}</p><a href={stop.href}>{stop.open}</a></section>
    {#if i < stops.length - 1}<button type="button" class="lk-btn wide" data-action="mj32.next" onclick={() => go(i + 1)}>Next</button>
    {:else}<a class="lk-btn wide" href="/challenges">Go to the challenges</a>{/if}
    {#if i > 0}<button type="button" class="lk-btn ghost wide" data-action="mj32.back" onclick={() => go(i - 1)}>Back</button>{/if}
    <a class="lk-btn ghost wide" href="/challenges">Skip</a>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .panel a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-weight: 600; }
  .small { font-size: calc(14px * var(--lk-a)); }
</style>
