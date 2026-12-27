<!-- MJ-23 Your week. F3 (22 Dec 2026): real. Actions only, his alone, never ranked and never compared with another week
     (Δ161). Plan steps are added on this phone; the server never learns of them. G107 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { MAJITA_CONFIG } from '$lib/majita.js';
  import { loadMine } from '$lib/progress-client';

  const copy = MAJITA_CONFIG.mj23;
  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  async function load() { got = null; got = await loadMine(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="MJ-23" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      <dl aria-label="Your week">
        <div class="stat"><dt>{copy.daysLabel}</dt><dd data-week="days" class:big={got.week.days > 0}>{got.week.days}</dd></div>
        <div class="stat"><dt>{copy.backedLabel}</dt><dd data-week="backed">{got.week.backed}</dd></div>
        <div class="stat"><dt>{copy.stepsLabel}</dt><dd data-week="steps">{got.week.steps}</dd></div>
      </dl>
      {#if !got.week.days && !got.week.backed && !got.week.steps}<p class="meta" data-quiet-week>{copy.quietWeekLine}</p>{/if}
      <p class="meta">A brother counts as backed when he thanks you with a shoutout or says your answer helped him.</p>
      {#if got.plansUnread}<p class="meta" role="note">Your Plans on this phone couldn't be read, so their steps are not counted here.</p>{/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your week" retry={load}/>
    {/if}
    <a class="quiet" href="/majita/week/check-ins">Your week in check-ins</a>
    <a class="quiet" href="/profile/days">All the days you showed up</a>
    <a class="quiet" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 "DM Sans", system-ui, sans-serif; text-decoration: underline; }
  dl { margin: 0; border-top: 1px solid var(--lk-hair); }
  /* L1509: the number first, then what it counts, read as one line */
  .stat { display: flex; flex-direction: row-reverse; align-items: baseline; justify-content: flex-end; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--lk-hair); }
  dt { min-width: 0; overflow-wrap: break-word; font: 500 min(calc(23px * var(--lk-a)), 10vw) / 1.15 var(--lk-display); font-synthesis: none; }
  dd { flex: none; min-width: 1.1ch; margin: 0; font: 500 min(calc(40px * var(--lk-a)), 16vw) / 1 var(--lk-display); color: var(--t-accent); font-variant-numeric: lining-nums; }
  .big { font-size: min(calc(112px * var(--lk-a)), 34vw); line-height: 0.8; padding: 8px 0 4px; } /* only a day he came is large: a big 0 would read as a telling-off */
  .stat:has(.big) dt { font-size: min(calc(30px * var(--lk-a)), 11vw); }
</style>
