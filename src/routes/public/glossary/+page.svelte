<!-- What the words mean (not on the 612 list; layout first drafted by Gemini, batch 21; rewritten 23 Dec 2026, G44). Mentor and Net words are left out: neither is built. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import AnswerList from '$lib/components/AnswerList.svelte';
  let { data } = $props();
</script>

<svelte:head><title>What the words mean · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="info" data-page="glossary">
    <h1>What the words mean</h1>
    <p class="lede">The words this app uses, in plain English.</p>
    <AnswerList items={data.items} search="Find a word" hint="Try Fireside or rally" none="That word is not in the list. Try another." />
    <p><a class="back" href="/public/faq">Common questions</a></p>
    <p><a class="back" href="/settings/about">Back to About and legal</a></p>
  </main>
</LookPage>

<style>
  .info { display: flex; flex-direction: column; gap: var(--rel-md); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
