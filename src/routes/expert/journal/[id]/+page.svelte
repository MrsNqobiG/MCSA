<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- PR-49 Shared journal entries (F361). ⟦CLINICIAN-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Entries he sent you</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-49">
  <h1>Entries he sent you</h1>
  {#if form && 'message' in form}<p class="box" role="alert">{form.message}</p>
  {:else if form && 'sent' in form}
    <p>From {form.handle}. He picked these. He may have left parts out.</p>
    {#each form.sent as e, i (i)}<section data-entry><h2>{WHEN.format(new Date(e.at))}</h2>{#if e.prompt}<p>He answered: {e.prompt}</p>{/if}<p class="msg">{e.text}</p></section>{/each}
    <p>For you only. Don't pass it on. If something here worries you, speak to him and to the on-call desk today. He can stop this at any time, and then it closes.</p>
    <a class="back" href="/expert/notes">Your session notes</a>
  {:else if data.state === 'down'}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.state === 'none'}<p class="box" role="status">There is nothing you can open here. He may have stopped it, or he is not in your care now.</p>
  {:else}<form method="POST"><p>{data.handle} sent you {data.entries === 1 ? 'one entry' : `${data.entries} entries`}{data.at ? ` on ${WHEN.format(data.at)}` : ''}. Opening is written down, and he can see that you did.</p><button>Open what he sent</button></form>{/if}
  <a class="back" href="/expert/journal">Back to journal entries</a>
</main>
