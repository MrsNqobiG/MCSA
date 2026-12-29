<!-- GM-19 Co-sign requests: the goals his men shared with him, the unanswered first. A name, a goal and where it stands. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
  const waiting = $derived(data.asks.filter((a) => !a.signed && !a.suggested));
  const answered = $derived(data.asks.filter((a) => a.signed || a.suggested));
</script>

<svelte:head><title>Co-sign requests · Men's Conference SA</title></svelte:head>

{#snippet rows(list: typeof data.asks)}
  <ul>
    {#each list as a (a.shareId)}
      <li><a class="lk-card lk-pad" href="/grootman/{a.mentorshipId}/cosign/{a.shareId}" data-sveltekit-preload-data="off"><b>{a.title}</b><span>{a.memberHandle}{' · '}{a.shown ? 'He showed you how it goes' : a.signed ? 'You co-signed' : a.suggested ? 'You suggested a tweak' : 'Waiting for you'}</span></a></li>
    {/each}
  </ul>
{/snippet}

<HelpLink />
<LookPage>
<main class="asks" data-screen-code="GM-19" data-state={data.failed ? 'error' : 'ok'}>
  <h1>Co-sign requests</h1>
  {#if data.failed}<p role="alert">These didn't load. <a href="/grootman/requests" data-sveltekit-reload>Try again</a></p>
  {:else}
    {#if waiting.length}{@render rows(waiting)}{:else}<p role="status">Nothing is waiting for you. When one of your men shares a goal, it shows here.</p>{/if}
    {#if answered.length}<h2>Answered</h2>{@render rows(answered)}{/if}
  {/if}
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .asks { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li a { margin: 0; display: flex; flex-direction: column; gap: 4px; min-height: 48px; color: inherit; text-decoration: none; overflow-wrap: anywhere; font-size: calc(16px * var(--lk-a)); }
  li span { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
