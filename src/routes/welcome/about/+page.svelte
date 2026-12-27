<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ON-05 What is MCSA? (Gemini batch 03, reviewed 19 Dec 2026). No account, nothing tracked or stored.
     No recorded clip exists, so there is no audio/video switch: the explainer is text, read aloud by the phone's own
     voice if he wants (nothing leaves the phone). Ends with the not-an-emergency notice. "Take me to majita" -> ON-27. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on05;
  let reading = $state(false);
  let voiceNote = $state('');

  function readAloud() {
    voiceNote = '';
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      voiceNote = 'This phone has no voice ready for read-aloud right now. Read the transcript below.';
      return;
    }
    window.speechSynthesis.cancel();
    reading = true;
    const utterances = copy.transcript.map((line) => new SpeechSynthesisUtterance(line));
    const last = utterances[utterances.length - 1];
    if (last) last.onend = () => { reading = false; };
    for (const u of utterances) window.speechSynthesis.speak(u);
  }

  onDestroy(() => stopReading()); // F22: the voice never follows him to the next page
  function stopReading() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    reading = false;
  }
</script>

<svelte:window onpagehide={stopReading} />
<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="What Men's Conference SA is: a brotherhood for South African men, 18 and over, where you use a handle and never your real name." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="about lk-open" data-screen-code="ON-05">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel" aria-labelledby="on05-player-h">
      <h2 id="on05-player-h">Listen</h2>

      <p class="meta">{copy.mediaPendingNote}</p>

      <div class="row">
        {#if reading}
          <button type="button" class="lk-btn ghost wide" onclick={stopReading}>
            <Icon name="volume-x" size={18}/> <span>Stop reading</span>
          </button>
        {:else}
          <button type="button" class="lk-btn ghost wide" data-action="on05.readAloud" onclick={readAloud}>
            <Icon name="volume-2" size={18}/> <span>Read it aloud</span>
          </button>
        {/if}
      </div>
      {#if voiceNote}
        <p class="meta" role="status" aria-live="polite">{voiceNote}</p>
      {/if}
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
  .row button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
