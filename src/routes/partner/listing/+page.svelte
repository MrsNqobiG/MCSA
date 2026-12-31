<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import KeptForm from '$lib/KeptForm.svelte';
  import { enhance } from '$lib/enhance';
  import PartnerForm from '$lib/PartnerForm.svelte';
  import type { Listing } from '$lib/server/partners';
  let { data, form } = $props();
  let keeper = $state<KeptForm>(); // F503
  const k = $derived((form && 'kept' in form && form.kept ? form.kept : data.p) as Listing);
</script>

<!-- N123 What men will read (F268). ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>What men will read</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N123">
  <h1>What men will read</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.p}<form method="POST" use:enhance={(i) => keeper?.send(i)} class="fields"><KeptForm bind:this={keeper} form="partner:listing" version={data.p.version} /><PartnerForm {k} version={data.p.version} most={data.most} languages={data.languages} provinces={data.provinces} /><button>Save</button></form>
  {:else}<p class="box" role="alert">Your listing could not be loaded. Open this page again in a moment.</p>{/if}
  <a class="back" href="/partner">My partner page</a>
</main>
