<!-- GM-32 Pairing ended or he asked for another (F365). No reason is shown: none is stored. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Your pairing has ended · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="end" data-screen-code="GM-32">
  {#if data.state === 'down'}<h1>Your pairing</h1><p role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.state === 'none'}<h1>Your pairing</h1><p role="status">There is nothing here now.</p>
  {:else}
    <h1>You and {data.handle} no longer walk together</h1>
    <p>Thanks for riding with him. It happens, and nothing is held against you.</p>
    <ul>
      <li>You no longer see the goals he shared with you.</li>
      <li>What you wrote to each other stays in your messages, as between any two men.</li>
      <li>{data.men ? `You walk with ${data.men === 1 ? 'one man' : `${data.men} men`} now.` : 'You walk with nobody now.'} The team may ask you about another man. You can always say no.</li>
    </ul>
    <a class="lk-btn wide" href="/grootman/support">Talk to the team</a>
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .end { display: flex; flex-direction: column; gap: 18px; }
  h1, p, li { margin: 0; overflow-wrap: anywhere; }
  p, li { font-size: calc(16px * var(--lk-a)); }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
</style>
