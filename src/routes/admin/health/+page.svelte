<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data } = $props();
  const h = $derived(data.h), at = (d: Date | string) => FMT_DATE_TIME.format(new Date(d));
  const times = (n: number) => (n === 1 ? 'once' : `${n} times`);
  const DAY = new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const bad = $derived(h?.card.filter((d) => d.saved || d.opened) ?? []);
</script>

<!-- N67 System health (F225). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>System health</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N67" data-state={h ? 'ok' : 'down'}>
  <h1>System health</h1>
  <p>Checked {at(data.at)}. Counts and times only, never a man's name or words.</p>
  {#if !h}<p class="box" role="alert">This could not be loaded, so we can't say how the system is. Open the page again in a moment.</p>
  {:else}
    <h2 id="found">What the app's own checks found</h2>
    {#if h.found.length}<ul class="rows" aria-labelledby="found">{#each h.found as f (f.what)}<li data-open={!!f.openSince}>
      <h3>{f.what}</h3>
      <p>{f.openSince ? `Open since ${at(f.openSince)}.` : 'Nothing is open.'} {f.today ? `Seen ${times(f.today)} in the last 24 hours, last at ${at(f.lastSeen!)}.` : 'Not seen in the last 24 hours.'}</p>
      <p><b>Do this:</b> {f.next}</p>
    </li>{/each}</ul>
    <p>A problem stays open until whoever runs the system has added a test that would catch it next time. It can't be closed here.</p>
    {:else}<p>Nothing is open, and nothing was found in the last 24 hours.</p>{/if}

    <h2 id="card">The help card on men's phones, last 7 days</h2>
    {#if bad.length}<ul class="rows" aria-labelledby="card">{#each bad as d (d.day)}<li><h3>{DAY.format(new Date(d.day))}</h3>
      {#if d.saved}<p>It did not save on a phone: {times(d.saved)}.</p>{/if}{#if d.opened}<p>The help page could not be fetched: {times(d.opened)}. A saved card opens then.</p>{/if}</li>{/each}</ul>
    {:else}<p>No phone told us of a problem.</p>{/if}
    <p>A phone with no signal can't tell us, so the real number may be higher.</p>

    <h2>Since the app last started</h2>
    <p>Lines for the log: {h.log.waiting} waiting, {h.log.lost} lost.</p>
    <p>Left out because it was busy: pictures {times(h.busy.pictures)}, the feed or reactions {times(h.busy.reactions)}, whole pages {times(h.busy.pages)}. Help is never left out.</p>
    <p>What men wrote with no signal waits on their own phones. We can't see or count it.</p>
  {/if}
  <a class="back" href="/admin/health">Check again</a>
  <a class="back" href="/staff/status">How MCSA is doing, in short</a>
  <a class="back" href="/admin/security">Security console</a>
  <a class="back" href="/admin/incidents">Something is wrong: write it down</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { padding: 0; margin: 0; gap: 0; }
  .plain-page .rows li { border: 0; border-radius: 0; border-bottom: 1px solid var(--line); padding: 14px 0; gap: 4px; }
</style>
