<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const DID: Record<string, string> = { yes: 'Published. Men can read it now.', back: 'Sent back with your note.' };
</script>

<!-- AD-10 Lessons to publish (F245). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Lessons to publish</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-10">
  <h1>Lessons to publish</h1>
  {#if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>Two professionals have said yes to these: the one who wrote it and another one. You publish it, or send it back.</p>
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.waiting.length}<ul class="rows">{#each data.waiting as l (l.id)}<li><a href="/admin/lessons/{l.id}">{l.title}</a><span>Written by {l.author}.{l.sensitive ? ' Sensitive: it waits for a clinician.' : ''}</span></li>{/each}</ul>{:else}<p>Nothing is waiting.</p>{/if}
    <h2>Live now</h2>
    {#if data.live.length}<ul class="rows">{#each data.live as l (l.id)}<li><a href="/better-man/lessons/{l.id}">{l.title}</a><span>Written by {l.author}.</span></li>{/each}</ul>{:else}<p>None yet.</p>{/if}
  {/if}
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 10px 0; display: flex; flex-direction: column; overflow-wrap: anywhere; }
  .rows a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--ink); }
</style>
