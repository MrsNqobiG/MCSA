<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data }: Pick<PageProps, 'data'> = $props();
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  const checked = $derived(data.lines.filter((l) => l.state === 'passed').length);
</script>

<!-- AD-08 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Help numbers and their checks</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-08">
  <h1>Help numbers and their checks</h1>
  {#if data.saved}<p class="box" role="status">Saved.</p>{/if}
  <p>{checked} of {data.lines.length} have passed a check recorded here. Men see every line, checked or not.</p>
  <p class="box">Recording a check here does not change the help card. The wording on the card, and taking a line off it, are changed by hand in the build, with the source.</p>
  {#if !data.may}<p class="box">Recording is switched off until the operator says who may do it.</p>{/if}
  <ul>
    {#each data.lines as l (l.index)}
      <li>
        <h2>{l.name}</h2>
        <p>{l.what}</p>
        <p><b>{l.number}</b></p>
        <p>{l.how === 'dialled' ? 'A person calls or messages it.' : 'Checked against its official published source, never dialled as a test.'}</p>
        {#if l.last}
          <p><b>{l.state === 'passed' ? 'Passed' : 'Failed'}: {data.results[l.how][l.last.result]}.</b> {when(l.last.at)}, by {l.last.by ?? 'a staff account that is gone'}.</p>
          {#if l.last.sourceName}<p>Source: {l.last.sourceName}, dated {l.last.sourceDate}.</p>{/if}
          {#if l.last.note}<p>Note: {l.last.note}</p>{/if}
          {#if l.state === 'failed'}<p class="box">Tell the operator today. Men still see this line until it is taken off in the build.</p>{/if}
        {:else}<p><b>Not yet checked.</b></p>{/if}
        {#if data.may}<a class="back" href="/admin/numbers/check?line={l.index}">Record a check of {l.name}</a>{/if}
      </li>
    {/each}
  </ul>
  <a class="back" href="/admin/numbers/log">Download every check (CSV)</a>
  <a class="back" href="/admin">Admin home</a>
</main>
