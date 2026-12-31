<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const off = $derived(form && 'off' in form ? form.off : undefined);
  const typed = $derived((form && 'typed' in form ? form.typed : {}) as Record<string, string>);
</script>

<!-- N12, staff side (F173). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Events</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N12-STAFF">
  <h1>Events</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.saved}<p class="box" role="status">{data.saved === 'off' ? 'Called off. The men who said they were coming are told.' : 'Posted. Men can see it now.'}</p>{/if}
  {#if data.down}<p class="box" role="alert">The events could not be loaded. Open this page again in a moment.</p>
  {:else}
    <ul class="rows">{#each data.events as e (e.id)}<li id="e-{e.id}" data-event={e.title}>
      <a href="/events/on/{e.id}">{e.title}</a>
      <span>{WHEN.format(new Date(e.from))} · {e.province ?? 'Online'}</span>
      {#if e.alone}<span data-alone>The community partner who was to run it is not on the list now. Call it off if it should not go on.</span>{:else if e.partner}<span>Run by {e.host}, a community partner.</span>{/if}
      {#if e.off}<span><b>Called off.</b> {e.off}</span>
      {:else}<span>{e.count === 1 ? '1 man is' : `${e.count} men are`} coming.{e.here ? ` ${e.here} checked in.` : ''}</span>
        {#if e.code && e.checkIn !== 'over'}<span>Code to show from 15 minutes after the start: <b data-code>{e.code}</b></span>{/if}
        <details open={off?.id === e.id}><summary>Call it off</summary><form method="POST" action="?/off{data.pages > 1 ? `&pages=${data.pages}` : ''}" class="fields"><input type="hidden" name="id" value={e.id} /><label>Why (the men read this)<input name="reason" required maxlength="200" value={off?.id === e.id ? off.why : ''} /></label><button>Call off {e.title}</button></form></details>{/if}
    </li>{:else}<li>No events yet.</li>{/each}</ul>
    {#if data.next}<a class="back" href="/admin/events?pages={data.next}#e-{data.events.at(-1)?.id}">Show later ones</a>{/if}
  {/if}
  <h2>Post an event</h2>
  <form method="POST" action="?/post" class="fields">
    <label>Type<select name="kind">{#each data.kinds as [v, w] (v)}<option value={v} selected={typed.kind === v}>{w}</option>{/each}</select></label>
    <label>Name<input name="title" required maxlength="80" value={typed.title ?? ''} /></label>
    <label>What it is<textarea name="about" required maxlength="800" rows="5" value={typed.about ?? ''}></textarea></label>
    {#if data.partners.length}<label>A community partner runs it<select name="partner"><option value="">No</option>{#each data.partners as p (p.id)}<option value={p.id} selected={typed.partner === p.id}>{p.name}</option>{/each}</select></label>{/if}
    <label>Who runs it{data.partners.length ? ' (leave it empty if you picked a partner)' : ''}<input name="host" maxlength="80" value={typed.host ?? ''} /></label>
    <label>Province<select name="province"><option value="">Online</option>{#each data.provinces as p (p)}<option selected={typed.province === p}>{p}</option>{/each}</select></label>
    <label>Where (not for online)<input name="place" maxlength="160" value={typed.place ?? ''} /></label>
    <label>Starts (South African time)<input type="datetime-local" name="from" required value={typed.from ?? ''} /></label>
    <label>Ends<input type="datetime-local" name="to" required value={typed.to ?? ''} /></label>
    <label>Tickets link (if there is one)<input type="url" name="tickets" maxlength="300" placeholder="https://" value={typed.tickets ?? ''} /></label>
    <button>Post it</button>
  </form>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  .rows a { min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; color: var(--ink); }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
</style>
