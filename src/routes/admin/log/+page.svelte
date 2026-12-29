<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data } = $props();
  const f = $derived(data.find);
  const more = $derived('?' + new URLSearchParams(Object.entries({ why: data.why, type: f.type, role: f.role, day: f.day, before: data.older }).filter((e): e is [string, string] => !!e[1])));
</script>

<!-- AD-07 The log (F177). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>The log</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-07" data-state={data.state}>
  <h1>The log</h1>
  <p>What staff and the system did. Lines are never changed or taken out. What men do themselves is recorded too, but not shown here: it could show who asked for help.</p>
  {#if data.chain?.broken}<p class="box" role="alert"><b>The log was changed, or a line is missing.</b> Don't rely on what you read below. Change nothing, and tell the other admins. <a href="/admin/chain">Open the chain check</a></p>
  {:else if data.chain?.last}<p>Last checked {FMT_DATE_TIME.format(new Date(data.chain.last.at))}: nothing in it was changed.</p>
  {:else if data.chain}<p>Nobody has checked yet that nothing in it was changed.</p>
  {:else}<p class="box" role="alert">We can't tell now if the log was changed. Open this page again in a moment.</p>{/if}
  <form method="GET" class="fields">
    <label>Why you are opening it (written down)<input name="why" required maxlength="200" value={data.why} /></label>
    <label>What happened<select name="type"><option value="">Anything</option>{#each data.types as [v, w] (v)}<option value={v} selected={f.type === v}>{w}</option>{/each}</select></label>
    <label>Who<select name="role"><option value="">Everyone</option>{#each data.roles as [v, w] (v)}<option value={v} selected={f.role === v}>{w}</option>{/each}</select></label>
    <label>Day<input type="date" name="day" value={f.day ?? ''} /></label>
    <button>Show the log</button>
  </form>
  {#if data.state === 'down'}<p class="box" role="alert">The log could not be read, so nothing is shown. Try again in a moment.</p>
  {:else if data.state === 'ok'}
    {#if data.rows.length}
      <ul class="rows" aria-label="Log lines, newest first">{#each data.rows as r (r.place)}<li>
        <b>{r.what}</b><span>{FMT_DATE_TIME.format(new Date(r.at))} · {r.role}{r.mark ? ` ${r.mark}` : ''}</span>{#if r.reason}<span>Reason: {r.reason}</span>{/if}
      </li>{/each}</ul>
    {:else}<p role="status">Nothing like that is in the log.</p>{/if}
    {#if data.older}<a class="back" href={more}>Older lines</a>{/if}
    {#if f.type || f.role || f.day || f.before}<a class="back" href="?why={encodeURIComponent(data.why)}">Clear filters</a>{/if}
  {/if}
  <a class="back" href="/admin/approvals">Find out whose mark it is</a>
  <a class="back" href="/admin/chain">Check that nothing was changed</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 4px; padding: 10px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
</style>
