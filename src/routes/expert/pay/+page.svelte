<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const FMT = new Intl.DateTimeFormat('en-ZA', { month: 'long', year: 'numeric', timeZone: 'UTC' }), month = (m: string) => FMT.format(new Date(`${m}-01T00:00:00Z`));
</script>

<!-- N51 My pay (F351). ⟦COPY-UNREVIEWED⟧ Counts only: no pay runs yet and no rate is set (operator). Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>My pay</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N51">
  <h1>My pay</h1>
  <p class="box"><b>Nothing is paid through MCSA yet.</b> The rates are set once there is money for them. This page counts what you did, so you can check it.</p>
  {#if !data.months}<p class="box" role="alert">Your counts could not be loaded. Open this page again in a moment.</p>
  {:else if !data.months.length}<p>Nothing to count yet in the last {data.most} months.</p>
  {:else}
    {#each data.months as m (m.month)}
      <section data-month={m.month}><h2>{month(m.month)}</h2>
        <dl>
          <div><dt>Hours on call</dt><dd>{m.hours}</dd></div>
          <div><dt>Questions answered</dt><dd>{m.answers}</dd></div>
          <div><dt>Sessions held</dt><dd>{m.sessions}</dd></div>
        </dl></section>
    {/each}
    <p>The last {data.most} months. Older ones are not shown.</p>
  {/if}
  <h2>How it is counted</h2>
  <ul>
    <li>Hours on call are the planned shifts you said yes to, once they are over. They count if a ticket comes in or not. Going on call outside the plan is not counted here.</li>
    <li>A session counts when its time has passed, unless you said you did not meet.</li>
    <li>MCSA never pays for passing a man on to somebody.</li>
    <li>No man is named here. Which sponsor a session belongs to is not worked out yet.</li>
  </ul>
  <a class="back" href="/settings/contact">Something is wrong: write to the team</a>
  <a class="back" href="/staff/rota">Your planned shifts</a>
  <a class="back" href="/expert/bookings">Your sessions</a>
  <a class="back" href="/expert">Back to your page</a>
</main>

<style>
  dl { margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-top: 1px solid var(--line); }
  dt, dd { margin: 0; }
  dd { font-weight: 700; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
</style>
