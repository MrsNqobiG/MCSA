<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { dayOf } from '$lib/sa-time';
  let { data, form } = $props();
  const kept = $derived(form && 'kept' in form ? form.kept : undefined);
  const STATE = { overdue: 'Late', due: 'Today', unplanned: 'Nothing planned', planned: 'Planned' };
</script>

<!-- GM-43 Grootman support log (F175). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Support for grootmen</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="GM-43">
  <h1>Support for grootmen</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.saved && !form}<p class="box" role="status">Saved.</p>{/if}
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <p>Talk to every grootman now and then. Support is offered: he can say no, and it changes nothing for him.</p>
    <ul class="rows">{#each data.men as g (g.grootman)}
      {@const mine = kept?.grootman === g.grootman ? kept : undefined}
      <li data-asked={g.asked ? 'yes' : 'no'} data-grootman={g.grootman} data-due={g.state}>
        <h2>{g.grootman}</h2>
        {#if g.asked}<p class="box"><b>He wrote to you and waits.</b> <a href="/admin/contact">Answer him</a></p>{/if}
        <p><b>{STATE[g.state]}.</b> {g.next ? `Next talk: ${dayOf(g.next)}.` : ''} Walks with {g.men === 1 ? '1 man' : `${g.men} men`}.{g.onBreak ? ' On a break.' : ''}</p>
        <p>{g.last ? `Last talk: ${dayOf(g.last.on)}${g.last.by ? `, by ${g.last.by}` : ''}.` : 'No talk is written down.'}</p>
        {#if g.last?.note}<blockquote>{g.last.note}</blockquote>{:else if g.last?.noteLost}<p>The note could not be read.</p>{/if}
        <details open={!!mine}><summary aria-label="Write down a talk, or plan one: {g.grootman}">Write down a talk, or plan one</summary>
          <form method="POST" class="fields"><input type="hidden" name="grootman" value={g.grootman} />
            <label>Day you spoke<input type="date" name="talkedOn" min={data.first} max={data.today} value={mine?.talkedOn ?? ''} /></label>
            <label>Note about him<textarea name="note" rows="4" maxlength="600" value={mine?.note ?? ''}></textarea></label>
            <p>Never write about his men. Admins read this, and he can ask for a copy.</p>
            <label>Day of the next talk<input type="date" name="nextOn" min={data.today} max={data.last} value={mine?.nextOn ?? ''} /></label>
            <button aria-label="Save: {g.grootman}">Save</button></form></details>
      </li>
    {:else}<li>No grootman walks with a man yet.</li>{/each}</ul>
  {/if}
  <a class="back" href="/admin/grootmen">Back to Grootmen</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  blockquote { margin: 0; padding: 10px 12px; border: 1px solid var(--line); white-space: pre-line; }
  .box a { display: inline-flex; align-items: center; min-height: 48px; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
</style>
