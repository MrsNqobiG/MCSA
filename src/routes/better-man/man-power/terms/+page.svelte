<!-- BM-24 · Man Power terms [P] (Screens List §3; Δ122, Δ123, Δ186). Reviewed from Gemini batch 14, 19 Dec 2026. What Man
     Power is → how it is earned → its only use → never expires, can't be bought, spent or transferred → who runs it (blank
     until set) → wording version and date. Wording UNSIGNED; CPA s35 is a lawyer question (MCSA_CANONICAL_DECISIONS.md).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { BETTER_MAN_MORE } from '$lib/better-man-more.js';

  const copy = BETTER_MAN_MORE.manPowerTerms;
  let speaking = $state(false);

  function readAloud() {
    speaking = speakLines([copy.title, copy.lead, ...copy.clauses, copy.runBy], loadAccess(), { lang: 'en', userContent: false }).ok;
  }
  function stopRead() {
    stopSpeaking();
    speaking = false;
  }
  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="terms lk-open" data-screen-code="BM-24">
  <h1>{copy.title}</h1>
  <p class="lede">{copy.lead}</p>
  {#if speaking}
    <button type="button" class="lk-btn ghost wide" onclick={stopRead}>Stop reading</button>
  {:else}
    <button type="button" class="lk-btn ghost wide" onclick={readAloud}>Read the terms aloud</button>
  {/if}
  <section class="panel">
    <ol>
      {#each copy.clauses as c (c)}<li>{c}</li>{/each}
    </ol>
    <p class="meta">{copy.runBy}</p>
    <p class="meta">{copy.legalStatus}</p>
    <p class="meta">{copy.wording}</p>
  </section>
  <p class="links"><a href="/profile/man-power/how" data-how-link>How Man Power works</a></p>
  <p class="links"><a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .terms { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
