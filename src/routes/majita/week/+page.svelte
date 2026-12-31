<!-- MJ-23 Your week. F3 (22 Dec 2026): real. Actions only, his alone, never ranked and never compared with another week
     (Δ161). Plan steps are added on this phone; the server never learns of them. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { MAJITA_CONFIG } from '$lib/majita.js';
  import { loadMine } from '$lib/progress-client';

  const copy = MAJITA_CONFIG.mj23;
  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  let coming = $state(false); // F331: the Plan steps on this phone are not in the numbers yet
  async function load() { got = null; coming = false; const all = await loadMine(fetch, (part) => { got = part; coming = true; }); got = all; coming = false; }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main data-screen-code="MJ-23" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      <dl aria-label="Your week">
        <div class="panel stat"><dt>{copy.daysLabel}</dt><dd data-week="days">{got.week.days}</dd></div>
        <div class="panel stat"><dt>{copy.backedLabel}</dt><dd data-week="backed">{got.week.backed}</dd></div>
        <div class="panel stat"><dt>{copy.stepsLabel}</dt><dd data-week="steps">{coming ? '…' : got.week.steps}</dd></div>
      </dl>
      <div class="wait" role="status">{#if coming}<p class="meta" data-plans-coming>Still adding the steps of your Plans from this phone.</p>{/if}</div><!-- ⟦COPY-UNREVIEWED⟧ -->
      {#if !coming && !got.week.days && !got.week.backed && !got.week.steps}<p class="meta" data-quiet-week>{copy.quietWeekLine}</p>{/if}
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
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  .wait:empty { margin-top: calc(-1 * var(--rel-md)); }
  dl { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  .stat { flex-direction: row; align-items: baseline; justify-content: space-between; }
  dt { font-size: calc(15px * var(--lk-a)); font-weight: 600; }
  dd { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1 var(--lk-display); color: var(--t-accent); font-variant-numeric: lining-nums; }
</style>
