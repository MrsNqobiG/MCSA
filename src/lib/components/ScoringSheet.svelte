<!-- Batch 05 · MJ-29 How scoring works [D] (C18 bottom sheet).
     Optional depth for strategists; joining stays one tap with nothing to learn first (Δ175). -->
<script lang="ts">
  import { Sheet } from '$lib/look/kit/index.js';
  import { MAN_POWER } from '$lib/challenges-client';

  let { open = $bindable(false) }: { open?: boolean } = $props();
</script>

<Sheet bind:open description="You never need this to join in." title="How scoring works">
  <p class="rule" data-screen-code="MJ-29">{MAN_POWER.challenge.scoring}</p>
  <a class="lk-btn wide" href="/challenges/walkthrough">Walk me through it</a>
  <button type="button" class="lk-btn ghost wide" onclick={() => (open = false)}>Close</button>
</Sheet>

<style>
  .rule { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.55; color: var(--t-text); }
</style>
