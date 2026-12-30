<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const STATE = { paused: 'Paused while a report is looked at', leaving: 'Stepping back', break: 'On a break', full: 'Full', free: 'Has room', staff: 'Has a staff role, so he gets no new man' };
  const free = $derived(data.men.reduce((n, g) => n + (g.state === 'free' ? g.places - g.men - g.asked : 0), 0)), numbers = $derived(Array.from({ length: data.most }, (_, i) => i + 1));
</script>

<!-- GM-41 Caseloads and waitlist (F382). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Grootmen and their places</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="GM-41">
  <h1>Grootmen and their places</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.saved}<p class="box" role="status">Saved.</p>{/if}
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Men who wait</h2>
    <p data-waiting={data.waiting.men}>{data.waiting.men ? `${data.waiting.men === 1 ? '1 man waits' : `${data.waiting.men} men wait`} for a grootman, the first since ${FMT_DAY.format(new Date(data.waiting.since!))}.` : 'Nobody is waiting.'} {free ? `${free === 1 ? '1 place is' : `${free} places are`} free.` : 'No place is free.'}</p>
    {#if data.waiting.men}<a class="back" href="/admin/grootmen">{free ? 'Match the next man' : 'See who waits'}</a>{/if}
    <h2>Grootmen</h2>
    <p>Each starts with {data.most} places, and that is the most for now. If you give one fewer, he keeps the men he walks with and gets no new one until he has room. He sees his number on his own page.</p>
    <ul class="rows">{#each data.men as g (g.grootman)}<li data-grootman={g.grootman} data-state={g.state}>
      <h3>{g.grootman}</h3>
      <p><b>{STATE[g.state]}.</b> Walks with {g.men} of {g.places}.{g.asked ? ` Asked about ${g.asked} more.` : ''}</p>
      {#if g.state !== 'staff'}<form method="POST" class="fields"><input type="hidden" name="grootman" value={g.grootman} />
        <label>Places for {g.grootman}<select name="places">{#each numbers as n (n)}<option value={n} selected={n === g.places}>{n}</option>{/each}</select></label>
        <button class="ghost" aria-label="Save the places: {g.grootman}">Save</button></form>{/if}
    </li>{:else}<li>There is no grootman yet.</li>{/each}</ul>
  {/if}
  <a class="back" href="/admin/grootmen">Back to Grootmen</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  .rows h3, .rows p { margin: 0; }
</style>
