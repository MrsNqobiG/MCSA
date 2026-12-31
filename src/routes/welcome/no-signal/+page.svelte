<!-- ON-26 First visit, no signal (Gemini batch 04 part 3, reviewed 19 Dec 2026). A plain screen (data-plain, no look
     kit): HelpLink first and outside main, then the plain link to the numbers before anything else. The numbers are
     only on /help (nothing typed here). Works with JavaScript off; stores nothing. ?card=missing shows the other note. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { resolveFirstVisitOfflineState } from '$lib/welcome-recovery.js';

  const copy = ONBOARDING_P2.on26;
  const cardState = $derived(resolveFirstVisitOfflineState(page.url.searchParams.get('card')));

  function retryLoad() {
    if (typeof window !== 'undefined') window.location.reload();
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="No signal on your first visit? Why the app may not be fully saved on this phone yet, and what to do next." /></svelte:head>

<HelpLink/>
<main class="help-plain" data-plain="" data-screen-code="ON-26" data-card-state={cardState}>
  <h1>{copy.title}</h1>

  <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>

  <section class="offline-box" role="status" aria-live="polite">
    <div class="art" aria-hidden="true">
      <svg width="56" height="56" viewBox="0 0 64 64" focusable="false">
        <circle class="ring" cx="32" cy="32" r="28" stroke-width="2" />
        <circle class="core" cx="32" cy="32" r="14" fill="none" stroke-width="3" />
      </svg>
    </div>
    <p class="headline">{copy.headline}</p>
    <p class="note">{copy.detail}</p>
    <p class="note">{cardState === 'card_saved' ? copy.cardSavedNote : copy.cardMissingNote}</p>
  </section>

  <nav class="acts" aria-label="Offline options">
    <button type="button" class="btn primary" data-action="on26.retry" onclick={retryLoad}>
      {copy.retryLabel}
    </button>
    <noscript>
      <a class="link" href="/" data-sveltekit-reload>Reload MCSA when signal returns</a>
    </noscript>
  </nav>
</main>

<style>
  .help-plain { font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; color: var(--t-text); background: var(--t-page); display: flex; flex-direction: column; gap: 18px; }
  h1 { margin: 8px 0 0; font-size: calc(26px * var(--access-text, 1)); line-height: 1.15; }
  .offline-box { padding: 16px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .art { display: flex; }
  .ring { fill: var(--t-wash); stroke: var(--t-line); }
  .core { stroke: var(--t-text); }
  .help-out { margin: 0; }
  .help-out a { min-height: 52px; padding: 12px 16px; border: 1.5px solid var(--t-text); border-radius: 3px; background: var(--t-text); color: var(--t-surface); font-size: calc(16px * var(--access-text, 1)); font-weight: 700; text-decoration: none; display: flex; align-items: center; justify-content: center; }
  .headline { margin: 0; font-size: calc(17px * var(--access-text, 1)); font-weight: 700; line-height: 1.35; }
  .note { margin: 0; font-size: calc(14.5px * var(--access-text, 1)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: 10px; }
  .btn { min-height: 52px; padding: 12px 16px; border: 1.5px solid var(--t-text); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font-family: system-ui, -apple-system, sans-serif; font-size: calc(15.5px * var(--access-text, 1)); font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .btn.primary { background: var(--t-text); color: var(--t-surface); }
  .link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-size: calc(15px * var(--access-text, 1)); font-weight: 600; }
</style>
