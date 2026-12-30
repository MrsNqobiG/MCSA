<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { WHEN } from '$lib/sa-time';
  import { quarterName } from '$lib/study-says';
  import type { Release } from '$lib/server/releases';
  let { data } = $props();
  const KIND = { report: 'Transparency report', table: 'Research table', finding: 'What a study found', sponsor: 'Sponsor report' }, OUT = { report: 'anybody can read it', table: 'the researcher has it', finding: 'the men in the study can read it', sponsor: 'the sponsor can read it with its link' };
  const name = (r: Release) => (r.kind === 'report' ? quarterName(r.name) : r.name.replace(/\d{4}-Q\d$/, quarterName));
  const to = (r: Release) => (r.kind === 'report' ? '/admin/transparency' : r.kind === 'table' ? `/admin/studies/request/${r.id}` : r.kind === 'sponsor' ? `/admin/sponsors/report?sponsor=${r.study}` : `/admin/studies/${r.study}`);
  const when = (r: Release) => WHEN.format(new Date(r.at)), somebody = 'somebody who is not here any more';
  const last = $derived(Math.max(1, Math.ceil(data.total / data.size)));
</script>

<!-- N68 Data releases (F366). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Data releases</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N68">
  <h1>Data releases</h1>
  <p>Nothing with a number about men leaves the team on one person's word. One admin checks it, a different one says yes.</p>
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Waiting for a second admin</h2>
    {#if data.waiting.length}<ul class="rows">{#each data.waiting as r (r.id)}<li data-release={r.id} data-state="waiting">
        <a class="back" href={to(r)}>{KIND[r.kind]}: {name(r)}</a><span>From {r.first ?? somebody}, {when(r)}. {r.mine ? 'You sent this, so a different admin must decide.' : 'You can decide this one.'}</span></li>{/each}</ul>
    {:else}<p>Nothing is waiting.</p>{/if}
    <h2>Decided</h2>
    {#if data.decided.length}<ul class="rows">{#each data.decided as r (r.id)}<li data-release={r.id} data-state={r.state}>
        <a class="back" href={to(r)}>{KIND[r.kind]}: {name(r)}</a>
        <span>{r.state === 'out' ? `Out since ${when(r)}: ${OUT[r.kind]}. Checked by ${r.first ?? somebody}, agreed by ${r.second ?? somebody}.` : `Refused. It did not go out.${r.second ? ` Refused by ${r.second}.` : ' Who refused it is in the log.'}`}</span></li>{/each}</ul>
      <p>{data.total === 1 ? 'One in all.' : `${data.total} in all.`}{last > 1 ? ` Page ${data.page} of ${last}.` : ''}</p>
      <p>What a study found can be taken away again by one admin. Then it is only in the log.</p>
    {:else}<p>{data.page > 1 ? 'Nothing on this page.' : 'Nothing was decided yet.'}</p>{/if}
    {#if data.page < last}<a class="back" href="?page={data.page + 1}">Older</a>{/if}{#if data.page > 1}<a class="back" href="/admin/releases">Newest</a>{/if}
    <h2>What is checked every time</h2>
    <ul>
      <li>A number under 10 is hidden, and so is a zero.</li>
      <li>If one hidden number could be worked out from the others, one more is hidden with it.</li>
      <li>In the transparency report, a number that is mostly one person is hidden. A research table can't be checked for that: the app sees only its totals, so ask the person who ran it.</li>
      <li>In a sponsor report, a number is also hidden when fewer than 10 men are not in it: the sponsor knows its own people.</li>
      <li>In one study, the same group with a different number can't go out twice.</li>
      <li>What a study found is written by hand. The app catches small numbers in it, but the second admin must read it.</li>
    </ul>
  {/if}
  <a class="back" href="/admin/log">The log</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 8px 0; gap: 0; overflow-wrap: anywhere; }
  .plain-page ul:not(.rows) { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
</style>
