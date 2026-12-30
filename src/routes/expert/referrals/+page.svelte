<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const day = (d: Date | string) => WHEN.format(new Date(d));
  const WHERE = { waiting: 'Waiting for his answer.', refused: 'He said no. Leave it there.', sent: 'He said yes. Your colleague has been told.', received: 'He said yes. Your colleague has read it.', booked: 'He booked with your colleague.', closed: 'Closed.' };
</script>

<!-- PR-33 Refer out, PR-34 My referrals (F222). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧: the National Health Act reading is not signed.
     Colleagues on MCSA only: no outside service is checked yet, and a man asks for a grootman himself. -->
<svelte:head><title>Pass a man on</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-33">
  <h1>Pass a man on</h1>
  {#if form?.message}<p class="box" role={form.ok ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <p>For a man who would be better helped by a colleague. He is asked first. If he says yes, your colleague gets the name he uses here and your name, and nothing else. He still books himself.</p>
    <p>If he is in danger, don't use this. <a href="/help" data-sveltekit-reload>Open the help numbers</a>.</p>
    <h2>Ask a man</h2>
    {#if !data.can.length}<p>You have no confirmed session to pass on. Each man is asked once per session.</p>
    {:else if !data.names.length}<p>Men can't book any of your colleagues right now.</p>
    {:else}
      <form method="POST" action="?/ask">
        <label for="r-man">Which man</label>
        <select id="r-man" name="session" required><option value="">Choose</option>{#each data.can as b (b.id)}<option value={b.id}>{b.man}, {b.at ? day(b.at) : `${b.day} ${b.time}`}</option>{/each}</select>
        <label for="r-to">Which colleague</label>
        <select id="r-to" name="colleague" required><option value="">Choose</option>{#each data.names as n (n)}<option>{n}</option>{/each}</select>
        {#if data.more.can}<p>These are your newest {data.can.length} sessions. Older ones are not in the list.</p>{/if}
        <p>Nobody is paid for passing a man on.</p>
        <button>Ask him</button>
      </form>
    {/if}

    <h2 id="sent">Men you passed on</h2>
    {#if data.sent.length}<ul aria-labelledby="sent">{#each data.sent as r (r.id)}<li data-referral={r.id} data-where={r.where}>
      <h3>{r.man}, to {r.to}</h3><p>{WHERE[r.where]}</p><p>Asked {day(r.at)}.</p>
      {#if !['refused', 'closed'].includes(r.where)}<form method="POST" action="?/close"><input type="hidden" name="id" value={r.id} /><button class="ghost" aria-label="{r.where === 'waiting' ? 'Take the question back' : 'Close this'}: {r.man}">{r.where === 'waiting' ? 'Take the question back' : 'Close this'}</button></form>{/if}
    </li>{/each}</ul>{#if data.more.sent}<p>There are more. Those still open come first, and closing one makes room for the next.</p>{/if}{:else}<p>Nobody yet.</p>{/if}

    <h2 id="got">Passed to you</h2>
    {#if data.got.length}<p>These men said yes. Each one books you himself if he wants to. Don't write to him first.</p>
      <ul aria-labelledby="got">{#each data.got as r (r.id)}<li data-passed={r.id}><h3>{r.man}</h3><p>From {r.from}, {day(r.at)}.</p>
        <form method="POST" action="?/close"><input type="hidden" name="id" value={r.id} /><button class="ghost" aria-label="Close this: {r.man}">Close this</button></form></li>{/each}</ul>
      {#if data.more.got}<p>There are more. These are the newest {data.got.length}. Close the ones you are done with and the others show here.</p>{/if}
    {:else}<p>Nobody right now.</p>{/if}
  {/if}
  <a class="back" href="/expert/bookings">Your sessions</a>
</main>

<style>
  select { max-width: 100%; min-width: 0; }
  form { max-width: 100%; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
  p a { color: inherit; }
  h3 { overflow-wrap: anywhere; }
</style>
