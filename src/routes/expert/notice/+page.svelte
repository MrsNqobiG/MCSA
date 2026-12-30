<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import ProNoticeText from '$lib/ProNoticeText.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const r = $derived(data.read);
</script>

<!-- PR-01 Professional notice (F232). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Before you send your papers</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-01">
  <h1>Before you send your papers</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  <ProNoticeText notice={data.notice} changed={r?.changed} />
  {#if data.down}<p class="box" role="alert">MCSA could not check if you have read this. Open the page again in a moment.</p>
  {:else if r?.current}<p class="box" role="status">You read this on <time datetime={r.at}>{WHEN.format(new Date(r.at))}</time>.</p>
  {:else}<form method="POST"><input type="hidden" name="wording" value={data.wording} /><p>This needs signal to be written down.</p><button>I have read this</button></form>{/if}
  <a class="back" href="/expert/check">Your check</a>
  <a class="back" href="/?screen=privacy">The privacy centre</a>
  <a class="back" href="/">Back to the app</a>
</main>
