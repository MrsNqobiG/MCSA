<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const DAY = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' } as const;
  const kept = $derived(form && 'kept' in form ? form.kept : null); // what he ticked is never lost to an error
  const open = (cell: string) => (kept ? kept.includes(cell) : !(data.closed as string[]).includes(cell));
</script>

<!-- N45 Availability, his week (F340). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Your hours</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N45">
  <h1>Your hours</h1>
  {#if form?.message}<p class="box" role={'saved' in form ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down}
    <p class="box" role="alert">Your hours could not be loaded. Open this page again in a moment.</p>
  {:else if data.none}
    <p class="box">There is no professional profile for you yet, so there are no hours to set.</p>
  {:else}
    <p>Tick the times a man can ask you for a session. It repeats every week, in South African time.</p>
    <p>Sessions you agreed to, and requests already waiting, stay as they are.</p>
    <form method="POST">
      {#each data.week as d (d)}
        <fieldset><legend>{DAY[d]}</legend>
          <div class="times">{#each data.times as t (t)}<label><input type="checkbox" name="open" value="{d} {t}" checked={open(`${d} ${t}`)} aria-label="{DAY[d]} {t}" /> {t}</label>{/each}</div>
        </fieldset>
      {/each}
      <button>Save</button>
    </form>
    {#if data.hand}{@const h = data.hand}
      <h2>How many men you have in hand</h2>
      <p data-hand={h.full ? 'full' : 'room'}><b>{h.men + (h.requests ?? 0)} of {h.most} at most.</b> {h.full ? 'So no new man can ask you for a session now. The men you already see still can.' : 'New men can ask you for a session.'}</p>
      <p>This counts {h.men === 1 ? '1 man' : `${h.men} men`} with a session, a request, or a session in the last {data.keptDays} days{h.requests === null ? '. We could not count the help requests you hold.' : ` and ${h.requests === 1 ? '1 help request' : `${h.requests} help requests`} you hold now.`} The clinical lead sets the number. It never stops a help request from going out.</p>
    {/if}
  {/if}
  <a class="back" href="/expert/pause">Away for a while? Pause instead</a>
  <a class="back" href="/staff/rota">Your planned on-call shifts</a>
  <a class="back" href="/expert/bookings">Back to your sessions</a>
</main>

<style>
  form { display: flex; flex-direction: column; gap: 0; }
  fieldset { border: 0; border-bottom: 1px solid var(--line); padding: 14px 0; margin: 0; }
  legend { font-weight: 700; padding: 0; float: left; width: 100%; }
  .times { clear: both; display: grid; grid-template-columns: repeat(auto-fill, minmax(6em, 1fr)); gap: 0 12px; }
  .times label { display: flex; align-items: center; gap: 10px; min-height: 48px; }
  .times input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
  button { margin-top: 18px; }
</style>
