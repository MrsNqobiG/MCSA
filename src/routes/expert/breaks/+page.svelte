<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const d = $derived(data.day), at = (t: string) => WHEN.format(new Date(t));
</script>

<!-- PR-43 Exposure and breaks (F209). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Your day, and a break</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-43" data-paused={d?.paused ? 'yes' : 'no'}>
  <h1>{d?.paused ? 'You are on a break' : 'Your day, and a break'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !d}
    <p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    {#if d.offered}<p class="box" role="status"><b>That is a lot for one day. Take a break?</b> Nobody asks you why.</p>{/if}
    {#if d.paused}<p>Since {at(d.paused)}. New men can't ask you for a session or a question. Your colleagues can take what waits on /review.</p>{/if}
    <h2>Today</h2>
    <dl>
      <div><dt>Posts reviewed</dt><dd>{d.today.reviewed}</dd></div>
      <div><dt>Help requests opened</dt><dd>{d.today.opened}</dd></div>
      <div><dt>Tickets taken</dt><dd>{d.today.taken}</dd></div>
      <div><dt>Questions answered</dt><dd>{d.today.answered}</dd></div>
    </dl>
    <p>This page is only yours. It is counted from your record. It is not a target, and nobody is compared.</p>
    <h2>On call</h2>
    <p>{#if !d.onCall}You are not on call.{:else if d.since}You are on call since {at(d.since)}{d.hours ? `, ${d.hours === 1 ? '1 hour' : `${d.hours} hours`}` : ''}.{:else}You are on call.{/if}</p>
    <h2>A break</h2>
    {#if !d.paused}<p>The queue holds. While you are away, new men can't ask you for a session or a question, and your colleagues can take what waits on /review.</p>{/if}
    <p>{#if d.onCall}<b>A break does not take you off call.</b> Urgent tickets still reach you, and the ones you hold stay with you. To hand those over, switch off call on your desk first.{:else}Tickets you hold stay with you.{/if}</p>
    {#if d.limitSet}<p>MCSA offers you one after {[d.limits.hoursOnCall && `${d.limits.hoursOnCall} hours on call`, d.limits.reviewedToday && `${d.limits.reviewedToday} posts reviewed in a day`].filter(Boolean).join(' or ')}. Take one sooner if you need it.</p>{:else}<p>No number is set yet for when MCSA offers you a break. Take one when you need it.</p>{/if}
    <form method="POST" action={d.paused ? '?/back' : '?/rest'}><button>{d.paused ? "I'm back" : 'Take a break'}</button></form>
  {/if}
  <a class="back" href="/staff/record">My record</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>

<style>
  dl { margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-top: 1px solid currentColor; }
  dt, dd { margin: 0; overflow-wrap: anywhere; }
  dd { font-weight: 700; }
</style>
