<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data } = $props();
  const STATE = { ok: 'Working', look: 'Look at this', down: 'Not as it should be', unknown: "Can't tell" };
  const back = $derived(data.role === 'admin' ? { href: '/admin', to: 'the admin page' } : data.role === 'moderator' ? { href: '/staff/shift', to: 'your shift' } : { href: '/expert', to: 'the on-call desk' });
</script>

<!-- PR-06 Status page, X-24 (F220). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>How MCSA is doing</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-06">
  <h1>How MCSA is doing</h1>
  <p>Checked {FMT_DATE_TIME.format(new Date(data.at))}. Counts only, never a man's name or words.</p>
  <p>The help numbers open with no signal and no account, whatever this page says.</p>
  {#if data.work && data.work.state !== 'over'}<p class="box" data-work={data.work.state}><b>{data.work.state === 'running' ? 'Work on the app is on now.' : 'Work on the app is planned.'}</b> {data.whats[data.work.what]}: {FMT_DATE_TIME.format(new Date(data.work.from))} to {FMT_DATE_TIME.format(new Date(data.work.to))}.</p>{/if}
  <ul class="rows">{#each data.checks as c (c.id)}<li data-check={c.id} data-state={c.state}><h2>{c.name}</h2><p><b>{STATE[c.state]}.</b> {c.line}</p></li>{/each}</ul>
  <a class="back" href="/staff/status">Check again</a>
  {#if data.role === 'admin'}<a class="back" href="/admin/health">The problems the app found</a>{/if}
  <a class="back" href={back.href}>Back to {back.to}</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  h2 { font-size: 17px; margin: 0 0 4px; }
</style>
