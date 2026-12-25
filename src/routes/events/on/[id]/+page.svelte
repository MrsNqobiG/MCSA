<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const e = $derived(data.e);
</script>

<!-- N12 One event (F173). ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>{e?.title ?? 'Event'}</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N12" data-state={data.state}>
  {#if !e}
    <h1>Event</h1><p class="box" role="alert">This event could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h1>{e.title}</h1>
    {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
    {#if data.saved && !form}<p class="box" role="status">{e.coming ? "Saved. You're coming." : 'Saved. You are not on the list.'}</p>{/if}
    {#if e.off}<p class="box"><b>Called off.</b> {e.off}</p>{:else if data.over}<p class="box">This event is over.</p>{/if}
    <p class="about">{e.about}</p>
    <dl><dt>When</dt><dd>{WHEN.format(new Date(e.from))} to {WHEN.format(new Date(e.to))}</dd><dt>Where</dt><dd>{e.place ? `${e.place}, ${e.province}` : 'Online'}</dd><dt>Who runs it</dt><dd>{e.host}</dd></dl>
    {#if !e.off && !data.over}
      {#if data.signedIn}
        <form method="POST" class="fields"><button name="coming" value={e.coming ? 'no' : 'yes'}>{e.coming ? "I'm not coming any more" : "I'm coming"}</button></form>
        <p>Only you see that you're coming. The people who run it see how many men, never who. Your name is taken off the list a week after the event.</p>
      {:else}<p><a href="/signin">Sign in</a> to say you're coming.</p>{/if}
      <a class="back" href="/events/on/{e.id}/calendar" download>Add to my calendar</a>
      <p>Your calendar will show the event's name.</p>
      {#if e.tickets}<a class="back" href={e.tickets} rel="noopener noreferrer">Tickets (opens another website)</a>{/if}
      {#if e.place}<a class="back" href="https://www.google.com/maps/search/?api=1&query={encodeURIComponent(`${e.place}, ${e.province}`)}" rel="noopener noreferrer">Directions (opens Google Maps)</a>{/if}
      {#if e.place}<h2>Before you go</h2><p>Tell someone where you are going. You can leave at any time, and you owe nobody a reason.</p>{/if}
    {/if}
  {/if}
  <a class="back" href="/events">All events</a>
</main>

<style>
  .about { white-space: pre-line; overflow-wrap: anywhere; }
  dl { margin: 0; display: grid; gap: 4px; }
  dt { font-weight: 700; }
  dd { margin: 0 0 8px; overflow-wrap: anywhere; }
</style>
