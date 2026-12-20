<!-- Batch 05 · MJ-29 How scoring works [D] (C18 bottom sheet).
     Optional depth for strategists; joining stays one tap with nothing to learn first (Δ175). -->
<script lang="ts">
  import { Sheet } from '$lib/look/kit/index.js';
  import { FIRESIDES_CHALLENGES_CONFIG } from '$lib/firesides-challenges.js';

  let { open = $bindable(false) }: { open?: boolean } = $props();
  const ch = FIRESIDES_CHALLENGES_CONFIG.challenges;
</script>

<Sheet bind:open description="Optional detail — joining any challenge is still one tap." title={ch.scoringTitle}>
  <p class="rule" data-screen-code="MJ-29">{ch.scoringRule}</p>
  <a class="lk-btn wide" href="/challenges/scoring">{ch.walkthroughLabel}</a>
<!-- F8 (screens fix, 20 Dec): one Close per sheet. The kit Sheet already has a 48 px Close (and Escape); a second
     button with the same name was a duplicate control for a screen reader and made the locator ambiguous. -->
</Sheet>

<style>
  .rule { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.55; color: var(--t-text); }
</style>
