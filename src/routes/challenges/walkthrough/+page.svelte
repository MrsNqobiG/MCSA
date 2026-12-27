<!-- MJ-32 Challenge walkthrough. F9 (22 Dec 2026). Four stops, one line each, with the real screen a tap away. Offered when he switches
     Man Power on and from "How scoring works"; nothing on the help path links here.
     G109 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MAN_POWER } from '$lib/challenges-client';

  const stops = MAN_POWER.challenge.walk;
  let i = $state(0), head = $state<HTMLElement>();
  const stop = $derived(stops[i]);
  function go(n: number) { i = n; head?.focus(); }
</script>

<svelte:head><title>How challenges work · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-screen-code="MJ-32" data-stop={i + 1}>
    <p class="small">Stop {i + 1} of {stops.length}</p>
    <h1 tabindex="-1" bind:this={head}>{stop.heading}</h1>
    <section class="panel"><p>{stop.line}</p><a href={stop.href}>{stop.open}</a></section>
    {#if i < stops.length - 1}<button type="button" class="lk-btn wide" data-action="mj32.next" onclick={() => go(i + 1)}>Next</button>
    {:else}<a class="lk-btn wide" href="/challenges">Go to the challenges</a>{/if}
    <div class="links">{#if i > 0}<button type="button" class="go" data-action="mj32.back" onclick={() => go(i - 1)}>Back</button>{/if}<a class="go" href="/challenges">Skip</a></div>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(19px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  h1 { font-size: min(calc(50px * var(--lk-a)), 13.5vw); }
  .panel a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .small { font-size: calc(14px * var(--lk-a)); }
  .links { display: flex; flex-wrap: wrap; gap: 0 24px; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
</style>
