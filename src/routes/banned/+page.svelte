<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (s: string) => FMT_DATE_TIME.format(new Date(s)), b = $derived(data.ban);
</script>

<!-- F200: what a ban means for him, and his second look. ⟦COPY-UNREVIEWED⟧ Plain, no jokes. Server-only (csr = false). -->
<svelte:head><title>Your place in the community · Men's Conference SA</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen="banned">
  <h1>{b?.holds ? "You can't take part for now" : 'Your place in the community'}</h1>
  {#if data.sent && !form}<p class="box" role="status">Sent. A different admin reads it and answers here.</p>{/if}
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.state === 'signed_out'}<p>Sign in to see this. Help never needs an account.</p><a class="back" href="/signin">Sign in</a>
  {:else if data.state === 'down'}<p class="box" role="alert">This could not be loaded. Open this page again in a moment. Help is open.</p>
  {:else if !b}<p>There is no ban on your account.</p><a class="back" href="/?screen=home">Back to the app</a>
  {:else}
    {#if b.holds}<p>Our team decided this on {at(b.since)}. {b.until ? `It ends on ${at(b.until)}.` : 'No end date has been set. It holds until our team ends it.'}</p>
    {:else}<p class="box">The ban of {at(b.since)} is over{b.over ? ` since ${at(b.over)}` : ''}. You can take part again.</p>{/if}
    <h2>Why</h2>
    <p>{b.reason}</p>
    {#if b.toHim}<p class="words">{b.toHim}</p>{/if}
    {#if b.holds}
      <h2>What it means</h2>
      <p>You can't read or write in the Firesides, crews or messages, and other men can't talk to you here.</p>
      <p><b>What stays open:</b> Help, your care, your sessions with professionals, your own journal, and everything we keep about you. You can still download it or delete your account.</p>
    {/if}
    {#if b.asked}
      <h2>Your second look</h2>
      <p class="words">{b.asked.words ?? "What you wrote can't be shown just now. It is kept."}</p>
      {#if b.answer}<p class="box"><b>{b.answer.outcome === 'lifted' ? 'The ban was ended.' : 'The ban stays.'}</b> {b.answer.reason}</p>{:else if b.holds}<p>You asked on {at(b.asked.at)}. It has no answer yet.</p>{/if}
    {:else if b.holds}
      <h2>Ask for a second look</h2>
      <p>You can ask once. An admin who did not make this decision reads it and answers.</p>
      <form method="POST" class="fields"><label>What should they know?<textarea name="words" rows="5" required maxlength={data.most}>{form?.words ?? ''}</textarea></label><button>Ask for a second look</button></form>
    {/if}
    {#if b.holds}
      <a class="back" href="/?screen=privacy">See, download or delete what we keep about you</a>
      <a class="back" href="/bookings">Your sessions with professionals</a>
      <a class="back" href="/settings/contact">Write to the team</a>
    {:else}<a class="back" href="/?screen=home">Back to the app</a>{/if}
  {/if}
</main>

<style>.words { white-space: pre-wrap; overflow-wrap: anywhere; }</style>
