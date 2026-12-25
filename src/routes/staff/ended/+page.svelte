<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const day = (at: string) => FMT_DAY.format(new Date(at));
</script>

<!-- MD-25 Access paused or removed, and PR-47 for a professional (F183, F189). ⟦COPY-UNREVIEWED⟧ Plain. Server-only (csr = false). -->
<svelte:head><title>Your staff role</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-25">
  <h1>Your staff role</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.sent && !form}<p class="box" role="status">Sent. A different admin reads it, and the answer comes to this page.</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.ended.length}<p>No staff role was taken away from you.</p>
  {:else}
    {#each data.ended as e (e.at)}
      <section class="box"><p><b>An admin ended your role as {e.was} on {day(e.at)}.</b></p><p>The reason they gave: {e.reason}</p></section>
      {#if e.answer}
        <section><h2>The answer to your second look</h2>
          <p><b>{e.answer.outcome === 'stays' ? 'The decision stays.' : 'The decision changes.'}</b> {day(e.answer.at)}. {e.answer.reason}</p>
          {#if e.answer.outcome === 'changes'}<p>{e.was === 'professional' ? 'Your papers are checked again by a person first. Until then you can\'t open staff pages.' : 'Another admin must agree before you get the role back. You are told when that happens.'}</p>{/if}</section>
      {:else if e.asked}<p>You asked for a second look on {day(e.asked.at)}. It has no answer yet.</p>
      {:else}
        <form method="POST" class="fields"><input type="hidden" name="id" value={e.id} />
          <h2>Ask for a second look</h2>
          <p>An admin who did not make this decision reads it and answers. You can ask once.</p>
          <label>What should they know? Leave out names and what men told you.<textarea name="words" rows="5" required maxlength={data.most} value={form?.kept ?? ''}></textarea></label>
          <button>Ask for a second look</button></form>
      {/if}
    {/each}
    <h2>What this changes</h2>
    <p>You can't open staff pages any more, and you get no staff alerts. Men who had a session with you were told it can't happen.</p>
    <p>Your account is still yours. You can use MCSA like any other man here, and help is open to you as always.</p>
    <h2>Something else?</h2>
    <p>Write to the team. A person reads it and answers.</p>
    <a class="back" href="/settings/contact">Write to the team</a>
    <a class="back" href="/?screen=privacy">See what is kept about you</a>
  {/if}
  <a class="back" href="/">Back to the app</a>
</main>
