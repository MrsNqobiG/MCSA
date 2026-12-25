<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  let { data }: Pick<PageProps, 'data'> = $props();
</script>

<!-- N18 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>A brother asked for you</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N18">
  <h1>{data.from} asked for support</h1>
  <p>{when(data.at)}</p>
  {#if data.line}<p class="box">{data.line}</p>{/if}
  <h2>How to respond</h2>
  <ul>{#each data.respond as r (r)}<li>{r}</li>{/each}</ul>
  <a class="back" href="/messages">Go to your messages</a>
  <PlainNumbersBlock heading="If he is in danger, call." showCopy={false} />
  {#if data.back}<p class="box" role="status">That's fine. {data.from} is not told.</p>
  {:else}<form method="POST" action="?/back"><button class="ghost">I can't right now</button></form><p>{data.from} is not told.</p>{/if}
  <p>Is this heavy for you too? The numbers are for you as well.</p>
  <a class="back" href="/net">My Net</a>
</main>
