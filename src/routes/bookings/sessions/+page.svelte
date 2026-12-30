<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const m = $derived(data.mine);
  const count = (p: { per: number; used: number; kept: number }) => `You have used or booked ${p.used} of ${p.per} in ${data.year}.${p.kept ? ` ${p.kept} more ${p.kept === 1 ? 'is' : 'are'} kept for you, because you have started.` : ''}`;
</script>

<!-- F384: HP-24 your free sessions, and HP-25 the list when they are used up. ⟦COPY-UNREVIEWED⟧ Server-only (csr = false). -->
<svelte:head><title>Your free sessions</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-state={data.state}>
  <h1>Your free sessions</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.done}<p class="box" role="status">{data.done}</p>{/if}
  {#if data.state === 'signed_out'}<p>Sign in to see your free sessions.</p><a class="back" href="/signin">Sign in</a>
  {:else if data.state === 'down'}<p class="box" role="alert">This could not be loaded. Open this page again in a moment.</p>
  {:else if m}
    {#if data.tried && !m.canBook}<p class="box" role="status">That session was not booked.</p>{/if}
    <p>Sessions are free to you. Help in a crisis is never limited.</p>
    {#if !m.canBook}
      {#if m.canWait}
        <h2>The free sessions are used up for now</h2>
        {#if m.waiting}
          <p>You are on the list since {FMT_DAY.format(m.waiting.since)}. MCSA tells you in your notifications when one comes free.</p>
          <form method="POST" action="?/leave"><button class="ghost">Leave the list</button></form>
        {:else}<p>Join the list and MCSA tells you when one comes free.</p><form method="POST" action="?/wait{data.tried ? `&for=${data.year}` : ''}"><button>Join the list</button></form>{/if}
      {:else}<h2>You have used your free sessions for {data.year}</h2><p>New ones start on 1 January {data.year + 1}.</p>{/if}
      <h2>What you can do now</h2>
      <ul class="plain"><li><a class="back" href="/directory">Free services near you</a></li><li><a class="back" href="/ask-expert">Ask an expert</a></li><li><a class="back" href="/help" data-sveltekit-reload>Help now</a></li></ul>
    {:else}
      {#if m.waiting?.told}<p class="box" role="status">A free session is open. It is not held for you, so book soon. If you don't book within {data.hold} days you leave the list, and you can join again.</p>{/if}
      <a class="back" href="/?screen=experts">Book a session</a>
    {/if}
    {#if m.sponsor}
      <h2>Paid by {m.sponsor.name}</h2>
      <p>{count(m.sponsor)}{m.sponsor.out ? ' Their other sessions are used up or kept for men who have started.' : ''}</p>
      <p>These are used first. {m.sponsor.name} never learns that you joined or booked.</p>
    {/if}
    {#if m.general}
      <h2>The general pool</h2>
      <p>{count(m.general)}</p><p>These are for every man, with or without a sponsor's code.</p>
    {:else if !m.sponsor}<p>No limit is set. Pick a time that suits you.</p>{/if}
    <a class="back" href="/settings/sponsor-code">{m.sponsor ? 'Your sponsor code' : 'Add a code from your employer or a sponsor'}</a>
  {/if}
  <a class="back" href="/bookings">My bookings</a>
</main>
