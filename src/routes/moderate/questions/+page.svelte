<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  import { HELD } from '$lib/question-says';
  let { data, form } = $props();
  const why = $derived(encodeURIComponent(data.why));
  const DID: Record<string, string> = { through: 'Passed on, without his name.', held: 'Not passed on. He can read why.', help: 'Not passed on. He is offered help on his own page. Nobody else was told.' };
</script>

<!-- MD-28, before the talk (F387). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Questions for live talks</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-28">
  <h1>Questions for live talks</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  <p>You read each one before the professional does. You don't see who asked.</p>
  <p><b>If it sounds like he is in distress, don't pass it on.</b> Pick “He may need help”. This page can’t reach the on-call team yet.</p>
  {#if data.down}<p class="box" role="alert">The questions could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.own}<p>{data.own} waiting {data.own === 1 ? 'is' : 'are'} your own. Another moderator reads {data.own === 1 ? 'it' : 'them'}.</p>{/if}
    {#if data.items.length}<ul class="rows">{#each data.items as q, i (q.id)}<li data-ask>
        <p>{q.talk}, {WHEN.format(new Date(q.from))}</p>
        <blockquote id="q-{q.id}">{q.words}</blockquote>
        <form method="POST" class="fields" aria-label="Question {i + 1}">
          <input type="hidden" name="id" value={q.id} />
          <label>What happens with it?<select name="what" required aria-describedby="q-{q.id}">
            <option value="">Pick one</option><option value="through">Pass it on</option><option value="help">He may need help</option>
            <optgroup label="Don't pass it on">{#each Object.entries(HELD) as [v, w] (v)}<option value={v}>{w}</option>{/each}</optgroup></select></label>
          <button>Save</button>
        </form>
      </li>{/each}</ul>
      {#if data.more}<p>{data.more} more {data.more === 1 ? 'waits' : 'wait'}. They show here as you answer these.</p>{/if}
    {:else if !data.own}<p>No questions are waiting.</p>{/if}
  {/if}
  <a class="back" href="/moderate?why={why}">Back to the reports</a>
</main>

<style>
  .plain-page .rows { padding: 0; margin: 0; gap: 0; }
  .plain-page .rows li { border: 0; border-radius: 0; border-bottom: 1px solid var(--line); padding: 16px 0; display: flex; flex-direction: column; gap: 10px; overflow-wrap: anywhere; }
  blockquote { margin: 0; font-weight: 700; white-space: pre-wrap; }
  select { width: 100%; min-height: 48px; }
</style>
