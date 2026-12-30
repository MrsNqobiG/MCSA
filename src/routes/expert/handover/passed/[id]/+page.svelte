<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
</script>

<!-- PR-46 (F357) A note a man passed on. ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>A note he passed on to you</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-46">
  <h1>A note he passed on to you</h1>
  {#if form && 'message' in form}<p class="box" role="alert">{form.message}</p>
  {:else if form && 'text' in form}
    <h2>About {form.man}, from {form.from}</h2>
    <p class="msg" data-note>{form.text}</p>
    <p>He has read this too. Don't pass it on. He can see that you opened it, and he can stop this at any time.</p>
  {:else if data.state === 'down'}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.state === 'none'}<p class="box" role="status">There is nothing you can open here. He may have stopped it, or the booking has changed.</p>
  {:else}<form method="POST"><p>Opening it is written down, and he can see that you did.</p><button>Open the note</button></form>{/if}
  <a class="back" href="/expert/handover">Back to handing over</a>
</main>
