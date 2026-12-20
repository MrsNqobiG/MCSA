<!-- Batch 08 · MS-24 "Why am I seeing this?" [P] (reviewed 19 Dec 2026). Explains a notification strictly as "because
     you…" from his own actions or settings, never a guess about his state; an unknown source says so plainly.
     DEMO ONLY: notifications do not yet carry a source, so ?source= picks one of the synthetic lines in
     config/messages-safety.v0.json. Review: the settings link pointed to a route that does not exist (now the app's
     Settings screen); Gemini's decision number removed. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { buildWhySeeingExplanation, MESSAGES_NOTICES } from '$lib/messages-notices.js';

  const copy = MESSAGES_NOTICES.ms24;
  const info = $derived(buildWhySeeingExplanation(page.url.searchParams.get('source')));
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="why-page" data-screen-code="MS-24" data-source={info.source}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel highlight" role="status">
      <p class="explain" data-explanation="true">{info.explanation}</p>
      <a class="lk-btn wide" href="/?screen=settings">{copy.changeLabel}</a>
      <a class="lk-btn ghost wide" href="/?screen=notifs">Back to Notifications</a>
    </section>
  </main>
</LookPage>

<style>
  .why-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .explain { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; font-weight: 600; }
</style>
