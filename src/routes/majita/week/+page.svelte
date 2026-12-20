<!-- Batch 05 · MJ-23 Your week [D].
     Private weekly actions-only summary: days showed up, brothers backed, steps done.
     Never ranked, never shown as a decline, never used for competing (Δ161).
     Reviewed 19 Dec: no store feeds these counts yet, so the page reads them from the address (demo) and says so.
     The MJ-24 "week in check-ins" link was removed: that screen is on the check-in path (Crisis team), not in this branch. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { buildYourWeekSummary, MAJITA_CONFIG } from '$lib/majita.js';

  const copy = MAJITA_CONFIG.mj23;
  const daysShowedUp = $derived(Number(page.url.searchParams.get('days') ?? '0'));
  const brothersBacked = $derived(Number(page.url.searchParams.get('backed') ?? '0'));
  const stepsDone = $derived(Number(page.url.searchParams.get('steps') ?? '0'));

  const summary = $derived(buildYourWeekSummary({ daysShowedUp, brothersBacked, stepsDone }));
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="week" data-screen-code="MJ-23">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <p class="note" role="note">Not connected yet: these counts are a preview, not your real week.</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <dl class="stats" aria-label="Your weekly action counts">
      <div class="stat">
        <dt>{copy.daysLabel}</dt>
        <dd>{summary.daysShowedUp}</dd>
      </div>
      <div class="stat">
        <dt>{copy.backedLabel}</dt>
        <dd>{summary.brothersBacked}</dd>
      </div>
      <div class="stat">
        <dt>{copy.stepsLabel}</dt>
        <dd>{summary.stepsDone}</dd>
      </div>
    </dl>

    <p class="note" role="status">{summary.note}</p>

    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<style>
  .week { display: flex; flex-direction: column; gap: var(--rel-md); }
  .stats { margin: 0; display: grid; grid-template-columns: 1fr; gap: 10px; }
  .stat { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .stat dt { font-size: calc(15px * var(--lk-a)); font-weight: 600; color: var(--t-text); }
  .stat dd { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1 var(--lk-display); color: var(--t-accent); }
  .note { margin: 0; padding: 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
</style>
