<!-- BM-45 · Ask the brother's fund (private) [D] (Screens List §3; Δ049, Δ090, Δ186). Reviewed and rebuilt from Gemini
     batch 14, 19 Dec 2026. What the fund is → what it can pay for → "not connected yet". There is no server route for fund
     requests, so this page sends nothing and says so: Gemini's version showed "request sent quietly" for a request kept
     only in the phone's plain storage (rule: no fake success). Allocating the fund is human-only (Δ044). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_MORE } from '$lib/better-man-more.js';

  const copy = BETTER_MAN_MORE.brothersFund;
</script>

<svelte:head><title>Ask the brother's fund · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="fund" data-screen-code="BM-45">
  <p class="lk-label demo-chip" role="note">Demo · no fund yet</p>
  <h1>{copy.title}</h1>
  <p class="lede">{copy.lead}</p>
  <section class="panel" aria-labelledby="pay-h">
    <h2 id="pay-h">What it would pay for</h2>
    <ul>
      {#each copy.items as item (item.id)}<li>{item.label}</li>{/each}
    </ul>
    <p class="meta">{copy.privacyNote}</p>
  </section>
  <p class="notice" role="status">{copy.notConnected}</p>
  <p class="links"><a href="/better-man/courses">Free courses</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .fund { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  ul { margin: 0; padding-left: 20px; }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-weight: 600; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
