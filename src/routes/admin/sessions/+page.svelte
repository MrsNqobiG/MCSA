<!-- F21: the staff side of HP-26, HP-29 and HP-31. Which man asked is never shown here; answers only in full groups of ten. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { AFTER } from '$lib/bookings-flow.js';
  let { data } = $props();
  const list = (n: Record<string, number>, names: Record<string, string>) => Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${names[k] ?? k} ${v}`).join(', ');
</script>

<svelte:head><title>Sessions · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="AD-SESSIONS">
  <h1>Sessions</h1>
  <p class="lede">You don't see which man asked, only which professional has not answered.</p>
  <section aria-labelledby="w-h"><h2 id="w-h">Waiting more than {AFTER.unansweredHours} hours</h2>
    {#if data.waiting.length}
      <ul>{#each data.waiting as w, i (i)}<li><p><b>{w.expert}</b></p><p>Asked for {w.day}, {w.time}. Waiting {w.hours} hours.</p></li>{/each}</ul>
    {:else}<p>Nobody is waiting that long.</p>{/if}
    <p>{data.missed === 1 ? '1 request' : `${data.missed} requests`} in the last 30 days passed without an answer.</p>
  </section>
  <section aria-labelledby="r-h"><h2 id="r-h">How was it?</h2>
    {#if data.ratings.length}
      <ul>{#each data.ratings as r (r.expert)}<li><p><b>{r.expert}</b></p><p>{r.n} men: {r.good} good, {r.okay} okay, {r.notGood} not good.</p>{#if Object.keys(r.chips).length}<p>{list(r.chips, AFTER.chips)}</p>{/if}</li>{/each}</ul>
    {:else}<p>No professional has answers from {data.groupOf} men yet. Totals close in tens, and smaller numbers are never shown.</p>{/if}
  </section>
  <section aria-labelledby="f-h"><h2 id="f-h">After the first booking</h2>
    {#if data.first}<p>{data.first.n} answers. {data.first.yes} said it was their first time talking to a professional.</p><p>What nearly stopped them: {list(data.first.stopped, AFTER.stopped) || 'no answers'}.</p>
    {:else}<p>Fewer than {data.groupOf} answers so far.</p>{/if}
  </section>
  <p><a class="back" href="/admin/sessions/check-in">Check in with a professional</a></p>
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  p, h2 { margin: 0; overflow-wrap: anywhere; }
  section { display: flex; flex-direction: column; gap: 10px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 6px; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
