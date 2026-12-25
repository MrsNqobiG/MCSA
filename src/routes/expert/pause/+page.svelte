<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const n = (x: number, one: string, more: string) => `${x} ${x === 1 ? one : more}`;
</script>

<!-- PR-45 Pause or step back, the pause only (F166). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Pause for a while</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-45" data-paused={data.since ? 'yes' : 'no'}>
  <h1>{data.since ? 'You are paused' : 'Pause for a while'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.down}
    <p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    {#if data.since}
      <p>Since {FMT_DAY.format(new Date(data.since))}. Men don't see you in the list, and can't ask you for a session or a question.</p>
    {:else}
      <p>Nobody asks you why. You can come back whenever you want.</p>
      <ul class="plain">
        <li>Men no longer see you in the list, and can't ask you for a session or a question.</li>
        <li>What men have already asked you stays with you until you answer it.</li>
      </ul>
    {/if}
    {#if data.coming || data.asked}
      <p>Still with you: {[data.coming ? n(data.coming, 'session coming up', 'sessions coming up') : '', data.asked ? n(data.asked, 'request to answer', 'requests to answer') : ''].filter(Boolean).join(' and ')}. They don't stop by themselves.</p>
      <a class="back" href="/expert/bookings">Your sessions</a>
      <a class="back" href="/expert/handover">Can't make them? Tell the men, and name a colleague</a>
    {/if}
    <p><b>{data.onCall ? 'You are on call.' : 'You are not on call.'}</b> A pause does not change that, or any ticket you hold. The switch is on your desk.</p>
    <form method="POST" action={data.since ? '?/back' : '?/pause'}><button>{data.since ? "I'm back" : 'Pause now'}</button></form>
  {/if}
  <a class="back" href="/staff/goodbye">Step back for good</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>
