<!-- GM-29 My pay (F365). Grootmen are paid (operator, 19 Oct). What counts, the rates and where the money comes from are the operator's and are not decided, so no number is shown. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Your pay · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="pay" data-screen-code="GM-29">
  <h1>Your pay</h1>
  {#if data.down}<p role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.his}<p role="status">You don't walk with anyone as a grootman now, so there is nothing here.</p>
  {:else}
    <p><b>Grootmen are paid. Nothing is paid yet.</b> Pay starts once there is money for it.</p>
    <h2>What is not settled</h2>
    <ul><li>What counts towards your pay.</li><li>How much it is.</li><li>From which day.</li></ul>
    <p>When it is settled, you will read it here before anything is counted.</p>
    <h2>What you were paid</h2>
    <p>No payments yet.</p>
    <a class="lk-btn wide" href="/settings/contact?about=grootman">Ask the team about pay</a>
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .pay { display: flex; flex-direction: column; gap: 14px; }
  h1, h2, p { margin: 0; overflow-wrap: anywhere; }
  p, li { font-size: calc(16px * var(--lk-a)); }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
</style>
