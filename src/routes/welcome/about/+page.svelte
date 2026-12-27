<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ON-05 What is MCSA? (Gemini batch 03, reviewed 19 Dec 2026). No account, nothing tracked or stored.
     No recorded clip exists, so there is no audio/video switch: the explainer is text, read aloud by the phone's own
     voice if he wants (nothing leaves the phone). Ends with the not-an-emergency notice. "Take me to majita" -> ON-27. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/ReadAloud.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on05;
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="What Men's Conference SA is: a brotherhood for South African men, 18 and over, where you use a handle and never your real name." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="about lk-open" data-screen-code="ON-05">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel" aria-labelledby="on05-player-h">
      <h2 id="on05-player-h">Listen</h2>

      <p class="meta">{copy.mediaPendingNote}</p>

      <ReadAloud lines={copy.transcript} label="Read it aloud" action="on05.readAloud"/>
    </section>

    <section class="panel" aria-labelledby="on05-tx-h">
      <h2 id="on05-tx-h">{copy.transcriptHeading}</h2>
      {#each copy.transcript as para (para)}
        <p class="tx">{para}</p>
      {/each}
    </section>

    <nav class="acts" aria-label="Continue">
      <a class="lk-btn wide" href="/welcome/age" data-action="on05.enter">{copy.ctaLabel}</a>
      <a class="lk-btn ghost wide" href="/welcome/invite">I was given an invite</a>
      <a class="lk-btn ghost wide" href="/" data-sveltekit-reload>{copy.backLabel}</a>
    </nav>

    <p class="meta">{copy.noTrackingNote}</p>
  </main>
</LookPage>

<style>
  .about { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .tx { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.55; color: var(--t-text); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
