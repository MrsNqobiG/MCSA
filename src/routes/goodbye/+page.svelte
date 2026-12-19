<!-- N104 Goodbye (Gemini batch 11, reviewed 19 Dec 2026). Warm voice, no guilt, and the way to help without an account.
     Gemini's version showed made-up totals as if they were his, and a feedback box that
     said "saved" while sending nothing; both are removed (no route exists for either). The words are kept here so this
     page does not depend on another screen's config. Nothing stored, nothing sent. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  // ⟦COPY-UNREVIEWED⟧
  const copy = {
    title: 'Goodbye',
    thankYou: 'Thanks for every word you gave the brothers here, mfethu. The door stays open.',
    honestDataNote:
      'Deleting everything also removes the saved help card from this phone. The help page still opens in any browser, with no account.'
  };
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="goodbye-page" data-screen-code="N104">
    <h1>{copy.title}</h1>

    <section class="panel highlight">
      <p class="lead-voice">{copy.thankYou}</p>
      <p class="meta">{copy.honestDataNote}</p>
    </section>

    <div class="acts">
      <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
      <a class="lk-btn ghost wide" href="/" data-sveltekit-reload>Back to MCSA start</a>
    </div>
  </main>
</LookPage>

<style>
  .goodbye-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .lead-voice { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.25 var(--lk-display); color: var(--t-text); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
