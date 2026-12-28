<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { stateOf } from '$lib/request-says';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
  const log = $derived(data.log), s = $derived(data.studies), last = $derived(Math.max(1, Math.ceil((log?.total ?? 0) / data.size)));
</script>

<!-- RS-01 Research console home (F376). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Research</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="RS-01">
  <h1>Research</h1>
  <p class="box"><b>Made-up data only.</b> No question here runs on real men's data. That needs their yes, an ethics approval and the lawyer first.</p>
  {#if !log || !s}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <h2>Studies</h2>
    <p>{s.draft + s.open + s.closed ? `${s.open} open, ${s.draft} in draft, ${s.closed} closed.` : 'No study yet.'}</p>
    <a class="back" href="/admin/studies">See the studies</a>
    <a class="back" href="/admin/studies/consent">Who said yes to research</a>
    <h2>Every question researchers asked</h2>
    {#if log.total}<p>{log.open ? `${log.open} not finished. ` : ''}{log.total} in all.{last > 1 ? ` Page ${data.page} of ${last}.` : ''}</p>{/if}
    {#if log.list.length}<ul class="rows">{#each log.list as r (r.id)}<li data-request={r.state}><a class="back" href="/admin/studies/request/{r.id}">{r.team}</a><span>{r.question || 'No question yet.'}</span><span>{stateOf(r)}. Study: {r.study}. Link made on {FMT_DAY.format(new Date(r.at))}.</span></li>{/each}</ul>
    {:else}<p>{log.total ? 'Nothing on this page.' : 'Nobody asked anything yet. A link for a researcher is made on the page of an open study.'}</p>{/if}
    {#if data.page < last}<a class="back" href="?page={data.page + 1}">More</a>{/if}{#if data.page > 1}<a class="back" href="/admin/research">Back to the first page</a>{/if}
    <h2>Before a result goes out</h2>
    <ul><li>A group under 10 is hidden, and so is a zero.</li><li>If one group is hidden, a second one is too, so nobody can work it out.</li><li>The rest is to the nearest 5. Totals are left out.</li><li>A group that was already released can't go out again with another number.</li><li>One admin checks and a different one releases. No list of men ever goes out.</li></ul>
    <a class="back" href="/admin/releases">What went out, and what waits</a>
    <a class="back" href="/numbers">What we tell everybody about our numbers</a>
    <a class="back" href="/indicators">What men did, the page anybody can read</a>
  {/if}
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 8px 0; gap: 4px; overflow-wrap: anywhere; }
</style>
