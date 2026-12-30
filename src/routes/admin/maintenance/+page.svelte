<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (d: string) => FMT_DATE_TIME.format(new Date(d)), k = $derived((form?.kept ?? {}) as Record<string, string>);
  const DID: Record<string, string> = { add: 'On the list. Men read it from two days before.', off: 'Taken off. Nobody reads about it any more.', ended: 'Ended. Men now read that it is done.' };
  const HOURS = ['0.25', '0.5', '1', '2', '3', '4', '6', '8', '12', '24'];
</script>

<!-- N84 Maintenance, the admin's side (F444). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Planned work on the app</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N84">
  <h1>Planned work on the app</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>Type in work before you do it, so men know why something may not save. This page only tells them. It switches nothing off.</p>
  <p>Never plan work that stops the help numbers or the on-call alerts.</p>
  <h2>Now and coming</h2>
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if data.all.length}
    <ul class="rows">{#each data.all as w (w.id)}<li data-work={w.state}>
      <b>{data.whats[w.what]}</b><span>{at(w.from)} to {at(w.to)}. {w.state === 'running' ? 'On now.' : 'Not started.'}</span>
      <form method="POST" action="?/end"><input type="hidden" name="id" value={w.id} /><button class="ghost" aria-label="{w.state === 'running' ? 'It is done' : 'Take off'}: {data.whats[w.what]}, {at(w.from)}">{w.state === 'running' ? 'It is done' : 'Take off'}</button></form>
    </li>{/each}</ul>
  {:else}<p>Nothing is planned.</p>{/if}

  <h2>Plan work</h2>
  <form method="POST" action="?/add" class="fields">
    <label>What may not work<select name="what">{#each Object.entries(data.whats) as [v, name] (v)}<option value={v} selected={k.what === v}>{name}</option>{/each}</select></label>
    <label>From<input type="datetime-local" name="from" required value={k.from ?? data.now} /></label>
    <label>How many hours<select name="hours">{#each HOURS as h (h)}<option value={h} selected={(k.hours ?? '1') === h}>{h}</option>{/each}</select></label>
    <button>Tell the men</button>
  </form>
  <a class="back" href="/system/maintenance">What men read</a>
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; gap: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 14px 0; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; overflow-wrap: anywhere; }
  .rows span { font-size: 15px; }
  input, select { width: 100%; max-width: 100%; box-sizing: border-box; }
</style>
