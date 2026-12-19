<!-- Batch 05 · MJ-29 How scoring works [D] standalone route (also rendered as bottom sheet via ScoringSheet).
     Reviewed 19 Dec: "Walk me through it" pointed at the onboarding tour; it now opens MJ-32 as the spec says. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FIRESIDES_CHALLENGES_CONFIG } from '$lib/firesides-challenges.js';

  const ch = FIRESIDES_CHALLENGES_CONFIG.challenges;
</script>

<svelte:head><title>{ch.scoringTitle} · Fireside challenges</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="scoring" data-screen-code="MJ-29">
    <h1>{ch.scoringTitle}</h1>

    <section class="panel highlight">
      <p class="body">{ch.scoringRule}</p>
      <ul class="facts">
        <li><strong>Play:</strong> counts 100% of your lifetime Man Power.</li>
        <li><strong>Cheer:</strong> counts 50% of your lifetime Man Power.</li>
        <li><strong>Ties:</strong> always a warm draw — no tie-breaker.</li>
        <li><strong>No stakes:</strong> nobody ever loses Man Power by playing or losing.</li>
        <li><strong>Private totals:</strong> only you see your own Man Power total, and result cards show win/loss/draw, never numbers.</li>
      </ul>
    </section>

    <div class="acts">
      <a class="lk-btn wide" href="/challenges/walkthrough">{ch.walkthroughLabel}</a>
      <a class="lk-btn ghost wide" href="/challenges/new">Back to pick a rival</a>
    </div>
  </main>
</LookPage>

<style>
  .scoring { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.55; }
  .facts { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
