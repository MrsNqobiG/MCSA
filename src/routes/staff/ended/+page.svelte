<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const day = (at: string) => FMT_DAY.format(new Date(at));
</script>

<!-- MD-25 Access paused or removed, and PR-47 for a professional (F183, F189, F359). ⟦COPY-UNREVIEWED⟧ Plain. Server-only (csr = false). -->
<svelte:head><title>Your staff role</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-25">
  <h1>Your staff role</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.sent && !form}<p class="box" role="status">Sent. A different admin reads it, and the answer comes to this page.</p>{/if}
  {#if data.paper && !form}<p class="box" role="status">Your paper is in. A person checks it, and you are told.</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.ended.length}<p>No staff role of yours was stopped or ended.</p>
  {:else}
    {#each data.ended as e (e.id)}
      <section class="box"><p><b>{e.kind === 'ended' ? `An admin ended your role as ${e.was} on ${day(e.at)}.` : e.kind === 'lapsed' ? `Your work as a professional is stopped since ${day(e.at)}, because your registration lapsed.` : `An admin stopped your role as ${e.was} for now, on ${day(e.at)}.`}</b></p><p>The reason they gave: {e.reason}</p></section>
      {#if e.back}
        <section><h2>{e.back.how === 'paper' ? 'You sent a newer paper' : 'The stop is lifted'}</h2>
          <p>{day(e.back.at)}. {e.back.reason ?? ''} {e.was === 'professional' ? 'A person checks your papers before staff pages open again. You are told when that is done.' : 'Another admin must agree before you get the role back. You are told when that happens.'}</p></section>
      {:else if e.answer?.outcome === 'changes'}
        <section><h2>The answer to your second look</h2><p><b>The decision changes.</b> {day(e.answer.at)}. {e.answer.reason}</p>
          <p>{e.was === 'professional' ? 'Your papers are checked again by a person first. Until then you can\'t open staff pages.' : 'Another admin must agree before you get the role back. You are told when that happens.'}</p></section>
      {:else}
        {#if e.canSendPaper}
          <form method="POST" action="?/paper" enctype="multipart/form-data" class="fields"><input type="hidden" name="id" value={e.id} />
            <h2>Send a newer paper</h2>
            <p>For example your new yearly card. A person checks it before you work here again. Until then you see only your own check, as when you joined: not the wall, the rooms or your messages. Help stays open.</p>
            <label>PDF, JPG or PNG, at most 5 MB<input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png" /></label>
            <button>Send this paper</button></form>
        {:else if e.kind === 'paused'}<p>There is no end date. An admin lifts it, and you are told.</p>{/if}
        {#if e.answer}
          <section><h2>The answer to your second look</h2><p><b>The decision stays.</b> {day(e.answer.at)}. {e.answer.reason}</p></section>
        {:else if e.asked}<p>You asked for a second look on {day(e.asked.at)}. It has no answer yet.</p>
        {:else}
          <form method="POST" action="?/look" class="fields"><input type="hidden" name="id" value={e.id} />
            <h2>Ask for a second look</h2>
            <p>An admin who did not make this decision reads it and answers. You can ask once.</p>
            <label>What should they know? Leave out names and what men told you.<textarea name="words" rows="5" required maxlength={data.most} value={form?.kept ?? ''}></textarea></label>
            <button class={e.canSendPaper ? 'ghost' : undefined}>Ask for a second look</button></form>
        {/if}
      {/if}
    {/each}
    <h2>What this changes</h2>
    <p>You can't open staff pages, and you get no staff alerts. Shifts planned for you came off the plan. Men who had a session with you were told it can't happen.{data.ended[0].was === 'professional' ? ' A help request you held goes back to the team when its time runs out.' : ' A Fireside or crew you held waits for another moderator, and nobody sees your name on it as its moderator. Reports stay with the team.'}</p>
    <p>Your account is still yours, and help is open to you as always.</p>
    <h2>Something else?</h2>
    <p>Write to the team. A person reads it and answers.</p>
    <a class="back" href="/settings/contact">Write to the team</a>
    <a class="back" href="/?screen=privacy">See what is kept about you</a>
  {/if}
  <a class="back" href="/">Back to the app</a>
</main>
