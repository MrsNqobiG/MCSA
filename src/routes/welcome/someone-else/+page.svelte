<!-- ON-06 Here for someone else (Gemini batch 03, reviewed 19 Dec 2026). No account, nothing stored, never asks for
     the other man's name or details. The numbers are only on /help (one plain link here; nothing typed). G70: the "how to
     talk to him" guidance is out until a clinician signs it, as on /for-family; the draft words are in this file's history. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on06;
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="Here for someone else? You don't need an account, nothing is stored, and we never ask for his name." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="someone" data-screen-code="ON-06">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel" aria-labelledby="on06-danger-h">
      <h2 id="on06-danger-h">{copy.dangerHeading}</h2>
      <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
    </section>

    <nav class="acts" aria-label="More support">
      <a class="lk-btn wide" href="/for-family" data-action="on06.forFamily">{copy.forFamilyCta}</a>
      <a class="lk-btn ghost wide" href="/directory">{copy.directoryCta}</a>
      <a class="lk-btn ghost wide" href="/" data-sveltekit-reload>{copy.backLabel}</a>
    </nav>
  </main>
</LookPage>

<style>
  .someone { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .help-out { margin: 0; }
  .help-out a { min-height: 52px; padding: 12px 16px; border-radius: var(--lk-radius-btn); background: var(--t-text); color: var(--t-surface); font-family: system-ui, -apple-system, sans-serif; font-size: calc(16px * var(--lk-a)); font-weight: 700; text-decoration: none; display: flex; align-items: center; justify-content: center; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
