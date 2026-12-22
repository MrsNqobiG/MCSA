<!-- ON-06 Here for someone else (Gemini batch 03, reviewed 19 Dec 2026). No account, nothing stored, never asks for
     the other man's name or details. The numbers are only on /help (one plain link here; nothing typed). The talk
     guidance is draft copy, clinician-unsigned. Read-aloud uses the phone's own voice; nothing leaves the phone. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on06;
  let reading = $state(false);
  let voiceNote = $state('');

  function readAloud() {
    voiceNote = '';
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      voiceNote = 'This phone has no voice ready for read-aloud right now.';
      return;
    }
    window.speechSynthesis.cancel();
    reading = true;
    const utterances = copy.howToTalk.map((t) => new SpeechSynthesisUtterance(t));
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
<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="someone" data-screen-code="ON-06">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel" aria-labelledby="on06-danger-h">
      <h2 id="on06-danger-h">{copy.dangerHeading}</h2>
      <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
    </section>

    <section class="panel" aria-labelledby="on06-talk-h">
      <h2 id="on06-talk-h">{copy.howToTalkHeading}</h2>
      <p class="meta">{copy.howToTalkNote}</p>
      <ul class="guide">
        {#each copy.howToTalk as point (point)}
          <li>{point}</li>
        {/each}
      </ul>

      {#if reading}
        <button type="button" class="lk-btn ghost wide" onclick={stopReading}>
          <Icon name="volume-x" size={18}/> <span>Stop reading</span>
        </button>
      {:else}
        <button type="button" class="lk-btn ghost wide" data-action="on06.readAloud" onclick={readAloud}>
          <Icon name="volume-2" size={18}/> <span>Read guidance aloud</span>
        </button>
      {/if}
      {#if voiceNote}
        <p class="meta" role="status" aria-live="polite">{voiceNote}</p>
      {/if}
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
  .guide { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .help-out { margin: 0; }
  .help-out a { min-height: 52px; padding: 12px 16px; border-radius: var(--lk-radius-btn); background: var(--t-text); color: var(--t-surface); font-family: system-ui, -apple-system, sans-serif; font-size: calc(16px * var(--lk-a)); font-weight: 700; text-decoration: none; display: flex; align-items: center; justify-content: center; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .panel button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
