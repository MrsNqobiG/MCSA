<!-- Batch 06 · MJ-30 Challenge result card [D].
     Win, loss, or draw — NEVER numbers. Winners celebrated (C41), losers get a warm team line + C34 encouragement (Δ127),
     ties = warm draw (no tie-breaker), supporters see how their pick did, nobody loses points. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { MAJITA_P2, resolveChallengeResultCard } from '$lib/majita-part2.js';

  const copy = MAJITA_P2.mj30;
  const result = $derived(
    resolveChallengeResultCard({
      outcome: page.url.searchParams.get('outcome') ?? 'win',
      winnerName: page.url.searchParams.get('winner') ?? 'Fatherhood',
      teamName: page.url.searchParams.get('team') ?? 'Money & Hustle',
      role: page.url.searchParams.get('role') ?? 'player'
    })
  );
  const iconName = $derived(
    result.outcome === 'win' ? 'star' : result.outcome === 'draw' ? 'handshake' : 'heart-handshake'
  );
</script>

<svelte:head><title>{copy.title} · Fireside challenges</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="res" data-screen-code="MJ-30" data-outcome={result.outcome} data-no-numbers="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>

    <section class="card highlight" aria-live="polite">
      <span class="badge" aria-hidden="true"><Icon name={iconName} size={28}/></span>
      <p class="lk-label">{result.outcome === 'win' ? 'Win' : result.outcome === 'draw' ? 'Draw' : 'Finished'}</p>
      <h1>{result.heading}</h1>
      <p class="body">{result.body}</p>

      {#if result.encouragement}
        <p class="encourage" role="note">{result.encouragement}</p>
      {/if}

      <p class="meta">{copy.noNumbersNote}</p>
    </section>

    <nav class="acts" aria-label="Next steps">
      <a class="lk-btn wide" href="/challenges/leaderboard">{copy.leaderboardCta}</a>
      <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
    </nav>
  </main>
</LookPage>

<style>
  .res { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .card { padding: 24px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: inset 0 4px 0 var(--w-ember), var(--lk-lift); display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
  .badge { width: 56px; height: 56px; border-radius: 50%; background: var(--t-wash); color: var(--w-ember); display: grid; place-items: center; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
  .encourage { margin: 4px 0 0; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; font-weight: 600; color: var(--t-text); }
  .meta { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
