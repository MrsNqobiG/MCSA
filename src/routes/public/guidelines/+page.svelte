<!-- House rules (not on the 612 list; first drafted by Gemini, batch 21; rewritten 23 Dec 2026, G44). The rules are the
     ones the rooms really use. Gemini's extra rules, staff promises and appeal claims were left out. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>House rules · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="rules" data-page="guidelines">
    <h1>House rules</h1>
    <p class="lede">These apply in every Fireside. A room's moderator can write that room's own rules, which you will find under Resources in the room.</p>
    <ol>{#each data.rules as r (r)}<li>{r}</li>{/each}</ol>
    <section aria-labelledby="gl-break">
      <h2 id="gl-break">If someone breaks a rule</h2>
      <p>Tap Report on the post. A moderator will look. Nobody is told who reported.</p>
      <p>Worried about a man's safety? That is not a report. <a href="/worried">Get help for him</a>.</p>
    </section>
    <p><strong>No rule ever stands between you and help.</strong> The help numbers are always open.</p>
    <p><a class="back" href="/public/faq">Common questions</a></p>
    <p><a class="back" href="/settings/about">Back to About and legal</a></p>
  </main>
</LookPage>

<style>
  .rules { display: flex; flex-direction: column; gap: var(--rel-md); }
  ol { margin: 0; padding: 14px 16px 14px 36px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); font-weight: 600; }
  li { margin: 8px 0; }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
