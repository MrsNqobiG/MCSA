<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ON-25 Can't get back in (Gemini batch 04 part 3, reviewed 19 Dec 2026). Words and links only: no field, no lookup by
     any detail, and it does not touch recovery itself (the real recovery is /recover, unchanged; this page only links to
     it). Never a dead end: start fresh (ON-27), the help numbers, or back to /recover with a spare key. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';

  const copy = ONBOARDING_P2.on25;
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="cant-in lk-open" data-screen-code="ON-25">
    <h1>{copy.title}</h1>

    <section class="panel" role="note">
      <div class="ico" aria-hidden="true"><Icon name="lock" size={24}/></div>
      <p class="honest">{copy.honestLine}</p>
      <p class="detail">{copy.detail}</p>
    </section>

    <nav class="acts" aria-label="Next steps">
      <a class="lk-btn wide" href="/welcome/age" data-action="on25.startFresh">
        {copy.startFreshLabel}
      </a>
      <a class="lk-btn ghost wide" href="/help" data-sveltekit-reload data-action="on25.help">
        {copy.helpStillHereLabel}
      </a>
      <a class="back-link" href="/recover">{copy.tryRecoveryLabel}</a>
    </nav>
  </main>
</LookPage>

<style>
  .cant-in { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .ico { color: var(--t-accent); }
  .honest { margin: 0; font: 500 calc(32px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-text); }
  .detail { margin: 0; font-size: calc(14.5px * var(--lk-a)); line-height: 1.5; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .back-link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 600; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
</style>
