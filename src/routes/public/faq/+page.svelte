<!-- Common questions (not on the 612 list; layout first drafted by Gemini, batch 21; rewritten 23 Dec 2026, G44). Every answer has a proof in config/public-info.v0.json; cost, sponsors and "verified" numbers were left out: nothing in the app can back them. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import AnswerList from '$lib/components/AnswerList.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Common questions · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="info" data-page="faq">
    <h1>Common questions</h1>
    <p class="lede">Short answers about how the app works today.</p>
    <AnswerList items={data.items} search="Search the questions" hint="Try journal, signal or delete" none="No question matches that. Try another word." />
    <p><a class="back" href="/public/glossary">What the words mean</a></p>
    <p><a class="back" href="/settings/about">Back to About and legal</a></p>
  </main>
</LookPage>

<style>
  .info { display: flex; flex-direction: column; gap: var(--rel-md); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
