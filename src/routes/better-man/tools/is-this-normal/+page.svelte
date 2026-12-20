<!-- BM-39 · "Is this normal?" cards [D] (Screens List §3; Δ187). Reviewed from Gemini batch 13, 19 Dec 2026. Cards in plain
     words → each ends with "Talk it through with a pro" (BM-40) and "Talk to a brother". No scores. The card wording is
     ⟦CLINICIAN-UNSIGNED⟧ and must be clinician-signed and native-reviewed before real use; the page says so. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { BETTER_MAN_TOOLS } from '$lib/better-man-tools.js';

  const cards = BETTER_MAN_TOOLS.isThisNormalCards;
  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>Is this normal? · Better Man</title></svelte:head>

<HelpLink />
<LookPage>
<main class="itn" data-screen-code="BM-39">
  <h1>Is this normal?</h1>
  <p class="lede">Plain words on things many men carry quietly. No tests, no scores.</p>
  <p class="meta">Draft wording: a clinician has not signed these cards yet.</p>
  <ul class="list">
    {#each cards as c (c.id)}
      <li class="panel">
        <h2>{c.title}</h2>
        <p>{c.body}</p>
        <button type="button" class="lk-btn sm ghost" onclick={() => speakLines([c.title, c.body], loadAccess(), { lang: 'en', userContent: false })}>Read aloud<span class="sr-only">: {c.title}</span></button>
        <div class="row">
          <a class="lk-btn sm" href="/better-man/pros">Talk it through with a pro</a>
          <a class="lk-btn sm ghost" href="/?screen=rooms">Talk to a brother</a>
        </div>
      </li>
    {/each}
  </ul>
  <p class="links"><a href="/better-man/tools">All tools</a></p>
</main>
</LookPage>

<style>
  .itn { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  h2 { margin: 0; font: 500 calc(19px * var(--lk-a)) / 1.2 var(--lk-display); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; line-height: 1.5; }
  .panel > button { align-self: flex-start; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  /* F7 (screens fix, 20 Dec): the codebase's one visually-hidden class (was a private ".vh"), so the 1.4.12 text-spacing
     check knows this text is meant to be off-screen */
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
