<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
</script>

<!-- GM-26 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>Something for you</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="GM-26">
  <h1>That was heavy. Want to talk it through?</h1>
  <p>Only if you want to.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.sent}
    <p class="box" role="status">Your note is with the MCSA team. The answer comes under Contact us in Settings.</p>
    <a class="back" href="/settings/contact">Open my notes</a>
  {:else if data.signedIn}
    <p>The team gets this note, with your handle and nothing about him: <q>{data.words}</q></p>
    <form method="POST"><input type="hidden" name="ref" value={data.ref} /><button>Ask to talk to the coordinator</button></form>
  {:else}<a class="back" href="/signin">Sign in to ask</a>{/if}
  <PlainNumbersBlock lines={data.lines} heading="Or talk to someone outside MCSA" showCopy={false} />
  <a class="back" href="/grootman">Not now</a>
</main>
