<!-- Batch 09 · N27 Days you showed up (history) [D] (reviewed 19 Dec 2026). The total only grows; no missed-day
     failure marks, no streak-loss copy. DEMO ONLY: the dates are synthetic (no server record of "showing up" exists, and
     which actions count is an open operator item); ?empty=1 shows the empty state. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { buildDaysShowedUpSummary, PROFILE_SETTINGS } from '$lib/profile-settings.js';

  const copy = PROFILE_SETTINGS.n27;
  const emptyPreview = $derived(page.url.searchParams.get('empty') === '1');
  const summary = $derived(buildDaysShowedUpSummary(emptyPreview ? [] : copy.demoDays));
  const emptyProps = { icon: 'calendar', text: copy.emptyText };
</script>

<svelte:head><title>{copy.title} · Profile</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="days-page" data-screen-code="N27" data-only-grows="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if summary.isEmpty}
      <section class="panel">
        <EmptyState {...emptyProps}/>
      </section>
    {:else}
      <section class="panel highlight" role="status">
        <p class="lk-label">Total days showed up</p>
        <p class="big" data-days-total={summary.totalDays}>{summary.totalDays}</p>
        <p class="meta">Only grows. Gaps are never marked as failures.</p>
      </section>

      <section class="panel" aria-labelledby="n27-cal-h">
        <h2 id="n27-cal-h">Days recorded</h2>
        <ul class="cal-list">
          {#each summary.days as d (d)}
            <li>{d}</li>
          {/each}
        </ul>
        <p class="meta">{copy.whatCountsNote}</p>
      </section>
    {/if}

    <p class="small"><a href="/?screen=profile">Back to my profile</a></p>
  </main>
</LookPage>

<style>
  .days-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .big { margin: 0; font: 500 calc(38px * var(--lk-a)) / 1 var(--lk-display); color: var(--t-accent); }
  .cal-list { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .cal-list li { padding: 8px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); font-weight: 600; font-variant-numeric: tabular-nums; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
