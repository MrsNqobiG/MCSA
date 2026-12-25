<!-- F55 · the course-awards desk (BM-27, BM-28). An admin opens a voting period and names the courses, and may close it.
     It shows how many men voted, never who or for what. The catalogue is the build's own (demo courses until experts sign real ones). -->
<script lang="ts">
  import { tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import type { SubmitFunction } from './$types';

  let { data, form } = $props();
  let busy = $state(false), lost = $state(false);
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  const send: SubmitFunction = ({ cancel }) => {
    if (busy) { cancel(); return; }
    busy = true; lost = false;
    return async ({ result, update }) => {
      if (result.type === 'error') lost = true; else await update({ reset: result.type === 'success' });
      busy = false; await tick(); document.getElementById('desk-said')?.focus();
    };
  };
</script>

<svelte:head><title>Course awards · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="AD-awards">
  <h1>Course awards</h1>
  <p class="lede">Men vote for one course. Nobody sees who voted for what, and men never see a count.</p>
  <p class="meta" role="note"><b class="lk-label">Demo data</b> These are demo courses. No expert has written or checked them yet.</p>
  {#if lost}<p id="desk-said" class="said" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that was saved. Load this page again to see.</p>
  {:else if form?.message}<p id="desk-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}

  {#if data.state === 'open'}
    <h2>Voting is open</h2>
    <p>It closes on <time datetime={data.closesAt}>{day(data.closesAt)}</time>. {data.voted === null ? `Fewer than ${data.minVoters} men have voted so far.` : `${data.voted} men have voted.`}</p>
    <ul>{#each data.courses as c (c.id)}<li>{c.title}</li>{/each}</ul>
    <form method="POST" action="?/close" use:enhance={send}>
      <input type="hidden" name="id" value={data.periodId} />
      <p class="meta">Closing can't be undone. Men then see the course with the most votes. With fewer than {data.minVoters} voters no course is named, so that no man's vote can be worked out.</p>
      <button type="submit" class="lk-btn ghost" disabled={busy}>Close voting now</button>
    </form>
  {:else}
    {#if data.state === 'closed'}
      <h2>Last vote</h2>
      <p>Closed on <time datetime={data.closesAt}>{day(data.closesAt)}</time>. {data.voted === null ? `Fewer than ${data.minVoters} men voted, so no course is named.` : `${data.voted} men voted. Most votes: ${data.winners.join(' and ')}.`}</p>
    {/if}
    <h2 id="open-h">Open voting</h2>
    <form method="POST" action="?/open" use:enhance={send} aria-labelledby="open-h">
      <fieldset>
        <legend>Courses men can vote for (at least two)</legend>
        {#each data.catalogue as c (c.id)}<label class="pick"><input type="checkbox" name="courses" value={c.id} /> <span>{c.title}</span></label>{/each}
      </fieldset>
      <label for="days">How many days it stays open (1 to {data.maxDays})</label>
      <input id="days" name="days" inputmode="numeric" autocomplete="off" required />
      <button type="submit" class="lk-btn" disabled={busy}>Open voting</button>
    </form>
  {/if}
</main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, ul { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  ul { padding-left: 20px; }
  form { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  legend, label { font-weight: 600; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-weight: 400; }
  .pick input { width: 24px; height: 24px; flex: none; }
  #days { min-height: 48px; width: 8em; padding: 0 12px; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); }
  .meta { color: var(--t-muted); }
  .said:focus { outline: 2px solid var(--t-text); outline-offset: 4px; }
</style>
