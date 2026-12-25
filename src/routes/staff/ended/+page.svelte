<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
</script>

<!-- MD-25 Access paused or removed, the removal (F183). ⟦COPY-UNREVIEWED⟧ Plain. Server-only (csr = false). -->
<svelte:head><title>Your staff role</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-25">
  <h1>Your staff role</h1>
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.ended.length}<p>No staff role was taken away from you.</p>
  {:else}
    {#each data.ended as e (e.at)}
      <section class="box"><p><b>An admin ended your role as {e.was} on {FMT_DAY.format(new Date(e.at))}.</b></p><p>The reason they gave: {e.reason}</p></section>
    {/each}
    <h2>What this changes</h2>
    <p>You can't open staff pages any more, and you get no staff alerts. Men who had a session with you were told it can't happen.</p>
    <p>Your account is still yours. You can use MCSA like any other man here, and help is open to you as always.</p>
    <h2>Is this wrong?</h2>
    <p>Write to the team. A person reads it and answers.</p>
    <a class="back" href="/settings/contact">Write to the team</a>
    <a class="back" href="/?screen=privacy">See what is kept about you</a>
  {/if}
  <a class="back" href="/">Back to the app</a>
</main>
