<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import PartnerForm from '$lib/PartnerForm.svelte';
  import type { Listing } from '$lib/server/partners';
  let { data, form } = $props();
  const k = $derived((form && 'kept' in form && form.kept ? form.kept : data.p) as Listing);
</script>

<!-- N123 What men will read (F268). ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>What men will read</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N123">
  <h1>What men will read</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.p}<form method="POST" class="fields"><PartnerForm {k} version={data.p.version} most={data.most} languages={data.languages} provinces={data.provinces} /><button>Save</button></form>
  {:else}<p class="box" role="alert">Your listing could not be loaded. Open this page again in a moment.</p>{/if}
  <a class="back" href="/partner">My partner page</a>
</main>
