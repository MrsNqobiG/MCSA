<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data } = $props();
  const why = $derived(encodeURIComponent(data.why)), DID: Record<string, string> = { sent: 'Sent. Only the one who asked can read them.', refused: 'He is told no, with your reason.' };
</script>

<!-- MD-16, the list (F227). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Asked for earlier versions</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-16">
  <h1>Asked for earlier versions</h1>
  {#if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>A professional wants to read what a post said before it was changed. Nothing is sent unless one of you says yes.</p>
  {#if !data.asks}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if data.asks.length}<ul class="rows">{#each data.asks as a (a.id)}<li><a class="back" href="/moderate/edits/{a.id}?why={why}">{a.by}, {FMT_DATE_TIME.format(new Date(a.at))}</a></li>{/each}</ul>
  {:else}<p>Nobody is waiting.</p>{/if}
  <a class="back" href="/moderate?why={why}">Back to the reports</a>
</main>

<style>
  .plain-page .rows { padding: 0; margin: 0; gap: 0; }
  .plain-page .rows li { border: 0; border-radius: 0; border-bottom: 1px solid var(--line); padding: 4px 0; overflow-wrap: anywhere; }
</style>
