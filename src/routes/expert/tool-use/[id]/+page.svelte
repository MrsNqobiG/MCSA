<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import ToolCount from '$lib/ToolCount.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- PR-52 His tool use and trends (F364). ⟦CLINICIAN-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Tools he used</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-52">
  <h1>Tools he used</h1>
  {#if form && 'message' in form}<p class="box" role="alert">{form.message}</p>
  {:else if form && 'count' in form}
    <p>{form.handle} sent this on {WHEN.format(form.at)}. {data.say.still}</p>
    <h2>How often</h2>
    <ToolCount count={form.count} chartFrom={data.chartFrom} id="his" />
    <p>{data.say.ask}</p><p>{data.say.gaps}</p>
    <p>For you only. He can stop sharing this at any time, and then it closes.</p>
    <a class="back" href="/expert/notes">Your session notes</a>
  {:else if data.state === 'down'}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.state === 'none'}<p class="box" role="status">There is nothing you can open here. He may have stopped it or sent a newer one, or he is not in your care now.</p>
  {:else}<form method="POST"><p>{data.handle} sent you how often he finished each tool{data.at ? `, on ${WHEN.format(data.at)}` : ''}. Opening is written down, and he can see that you did.</p><button>Open what he sent</button></form>{/if}
  <a class="back" href="/expert/tool-use">Back to tools men used</a>
</main>
