<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- F155 (N28) The professional's side. ⟦COPY-UNREVIEWED⟧. Plain; server-only (csr = false). -->
<svelte:head><title>What he shared</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page">
  <h1>What he shared</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>
  {:else if form?.since}
    {#if form.name}<h2>Name</h2><p class="msg" data-name>{form.name}</p>{:else}<p>He chose not to share his name.</p>{/if}
    {#if form.area}<h2>Area</h2><p class="msg" data-area>{form.area}</p>{:else}<p>He chose not to share his area.</p>{/if}
    <p>Shared on {WHEN.format(new Date(form.since))}.</p>
    <p>For this booking only. Don't pass it on. He can see that you opened it, and he can stop sharing at any time.</p>
  {:else if data.state === 'down'}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.state === 'none'}<p class="box" role="status">There is nothing you can open here. He may have stopped sharing, or the booking has changed.</p>
  {:else}
    <p>He chose to share his real name, his area or both with you for this booking.</p>
    <form method="POST"><p>Opening it is written down, and he can see that you did.</p><button>Open what he shared</button></form>
  {/if}
  {#if data.tools && !form?.message}<p>He also chose to send you how often he uses each tool.</p><a class="back" href="/expert/tool-use/{data.tools}">See the tools he used</a>{/if}
  <a class="back" href="/expert">Back to your desk</a>
</main>
