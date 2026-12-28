<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  import { quarterName } from '$lib/quarter';
  import { LINES, say, HUDDLES_FROM, WHY_HIDDEN } from '$lib/sponsor-report-says';
  let { data } = $props();
  const r = $derived(data.r), day = (d: string) => FMT_DAY.format(new Date(d));
</script>

<!-- N75 What a sponsor reads (F368). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Server-only (csr = false). -->
<svelte:head><title>Sponsor report</title><meta name="robots" content="noindex" /></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N75" data-state={r ? 'ok' : data.down ? 'down' : 'unknown'}>
  {#if data.down}<h1>Sponsor report</h1><p class="box" role="alert">This page could not be loaded. Open the link again in a moment.</p>
  {:else if !r}<h1>Sponsor report</h1><p>This link does not work, or not any more. Ask the person at MCSA who sent it for a new one.</p>
  {:else}
    <h1>{r.sponsor}</h1>
    <p>{quarterName(r.quarter)}. Checked by two people on {day(r.at)}.</p>
    <dl>{#each LINES as [k, label] (k)}<div data-figure={k}><dt>{label}</dt><dd>{say(r[k])}</dd></div>{/each}</dl>
    <h2>How to read it</h2>
    <ul>
      <li>MCSA never shares who joined.</li>
      <li>Numbers are rounded down to the nearest 10.</li>
      <li>{WHY_HIDDEN}</li>
      <li>{HUDDLES_FROM}</li>
      <li>These numbers do not say why a man had a session, or if it helped.</li>
      <li>Please don't ask your people if they are one of these men.</li>
    </ul>
    <a class="back" href="/sponsors/report/{data.code}/file" download>Download it as a small text file</a>
    <p>This link works until {day(r.until)}.</p>
  {/if}
  <a class="back" href="/numbers">How our numbers are made</a>
</main>

<style>
  dl { margin: 0; } dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  dt { min-width: 0; overflow-wrap: anywhere; } dd { margin: 0; font-weight: 700; text-align: right; flex: none; max-width: 45%; }
  h1 { overflow-wrap: anywhere; } .plain-page ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
</style>
