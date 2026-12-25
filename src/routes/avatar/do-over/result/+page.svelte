<!-- ON-23 Do-over result (wording from the Screens List and Gemini's batch 04; recovered 23 Dec 2026, G49). DEMO: nobody can have a
     result yet, so both answers are shown as examples and the page never tells a man that his brothers decided something. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Do-over answer · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="res" data-screen-code="ON-23">
    <p class="lk-label demo-chip" role="note">DEMO DATA — examples, not your answer</p>
    <h1>Your do-over answer</h1>
    <p class="lede">You have no answer waiting, because do-overs aren't working yet. One day it will be one of these.</p>
    <section class="panel" aria-labelledby="on23-yes">
      <h2 id="on23-yes">Example: a yes</h2>
      <p>The brothers said yes. One more go.</p>
    </section>
    <section class="panel" aria-labelledby="on23-no">
      <h2 id="on23-no">Example: not this time</h2>
      <p>Not this time. The ready-made gallery is always open.</p>
    </section>
    <a class="lk-btn wide" href="/avatar/gallery">Open the gallery</a>
    <p><a class="back" href="/avatar/do-over">Back to do-overs</a></p>
  </main>
</LookPage>

<style>
  .res { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
</style>
