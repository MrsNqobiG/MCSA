<!-- N94 · Challenge library [D] (Screens List §3; Δ008, Δ093, Δ131). Reviewed from Gemini batch 13, 19 Dec 2026. 2–4 week SOLO
     challenges per theme → Start (N95). No ranking, no winners. Removed on review: the alcohol-free challenge (alcohol wording
     clinician-UNSIGNED, and its progress would be health data in plain phone storage) and a link to a Fireside "leaderboard". -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_TOOLS } from '$lib/better-man-tools.js';

  const challenges = BETTER_MAN_TOOLS.soloChallenges;
</script>

<svelte:head><title>Solo challenges · Better Man</title></svelte:head>

<HelpLink />
<LookPage>
<main class="solo" data-screen-code="N94">
  <h1>Solo challenges</h1>
  <p class="lede">A few weeks, at your own pace. No rankings, no winners, and you can leave any time without anyone knowing.</p>
  <ul class="list" aria-label="Solo challenges">
    {#each challenges as ch (ch.id)}
      <li class="panel">
        <p class="meta">{ch.theme} · {ch.weeks} weeks</p>
        <h2>{ch.title}</h2>
        <p>{ch.dailyAction}</p>
        <a class="lk-btn sm" href="/better-man/challenges/{encodeURIComponent(ch.id)}">Start<span class="sr-only"> {ch.title}</span></a>
      </li>
    {/each}
  </ul>
  <p class="links"><a href="/better-man/plans">My plans</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .solo { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
  .panel a { align-self: flex-start; }
  /* F7 (screens fix, 20 Dec): the codebase's one visually-hidden class (was a private ".vh"), so the 1.4.12 text-spacing
     check knows this text is meant to be off-screen */
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
