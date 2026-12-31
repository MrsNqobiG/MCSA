<!-- ON-07 Under 18: help for you (Gemini batch 03, reviewed 19 Dec 2026). AGE_POLICY is 18_PLUS (CLAUDE.md §3.6).
     A plain help surface: no look kit, no form, no field, no script work, nothing stored (not even the age answer).
     HelpLink first and outside main. The numbers themselves are only ever on /help (no number is typed here). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on07;
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="Men's Conference SA is for men 18 and over, so you can't open an account here. The help numbers are for any age." /></svelte:head>

<HelpLink />
<main class="help-plain" data-plain="" data-screen-code="ON-07">
  <h1>{copy.title}</h1>
  <p class="lead">{copy.kindLine}</p>

  <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>

  <p class="note" role="note">{copy.youthStatus}</p>
  <p class="note">{copy.zeroStorageNote}</p>

  <p class="foot"><a class="link" href="/" data-sveltekit-reload>{copy.backLabel}</a></p>
</main>

<style>
  .help-plain { font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; color: var(--t-text); background: var(--t-page); display: flex; flex-direction: column; gap: 18px; }
  h1 { margin: 8px 0 0; font-size: calc(26px * var(--access-text, 1)); line-height: 1.15; }
  .lead { margin: 0; font-size: calc(15.5px * var(--access-text, 1)); line-height: 1.5; }
  .note { margin: 0; padding: 12px 14px; border: 1.5px solid var(--t-line); border-radius: 3px; background: var(--t-wash); font-size: calc(14px * var(--access-text, 1)); line-height: 1.45; }
  .help-out { margin: 0; }
  .help-out a { min-height: 52px; padding: 12px 16px; border: 1.5px solid var(--t-text); border-radius: 3px; background: var(--t-text); color: var(--t-surface); font-size: calc(16px * var(--access-text, 1)); font-weight: 700; text-decoration: none; display: flex; align-items: center; justify-content: center; }
  .foot { margin: 0; padding-top: 8px; border-top: 1px solid var(--t-line); }
  .link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-size: calc(15px * var(--access-text, 1)); font-weight: 600; }
</style>
