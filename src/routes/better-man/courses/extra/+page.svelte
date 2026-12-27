<!-- BM-05 · Optional extra (premium course or ebook) [D] (Screens List §3; Δ003, Δ090). Reviewed from Gemini batch 12,
     19 Dec 2026. "Coming soon": there are no optional extras and no payments (a payment route is a §12.2 stop). Removed on
     review: an invented extra and its invented author line.
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Optional extras · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="extra lk-open" data-screen-code="BM-05">
  <p class="lk-label chip" role="note">Coming soon</p>
  <h1>Optional extras</h1>
  <section class="panel">
    <p class="body"><strong>Coming soon.</strong> There are no optional extras yet, and nothing can be bought in the app.</p>
    <p class="body">This is an optional extra. Basic lessons, help and the Firesides are always free.</p>
    <a class="lk-btn wide" href="/better-man/courses">Back to courses</a>
    <a class="lk-btn ghost wide" href="/better-man/brothers-fund">Ask the brother's fund</a>
  </section>
</main>
</LookPage>

<style>
  .extra { display: flex; flex-direction: column; gap: var(--rel-md); }
  .chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
</style>
