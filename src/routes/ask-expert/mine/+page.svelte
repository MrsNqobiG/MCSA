<!-- HP-23 My questions. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ ⟦LAWYER-UNSIGNED⟧ Waiting and answered in two plain lists
     (no tabs: nothing here needs the page's code). His yes is taken back here. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { KIND_NAME, when } from '$lib/ask-labels.js';
  let { data, form } = $props();
  const waiting = $derived(data.list.filter((q) => !q.answered));
  const answered = $derived(data.list.filter((q) => q.answered));
</script>

<svelte:head><title>My questions · Ask an expert</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
  <main data-screen-code="HP-23">
    <h1>My questions</h1>
    {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
    {#if data.done === 'taken'}<p class="box" role="status">Taken back. Your words are removed and the professional can no longer open it.</p>{/if}
    {#if data.done === 'stopped'}<p class="box" role="status">Done. Your yes is taken back: nobody can open your questions, and the ones with no answer yet are taken back.</p>{/if}

    {#if !data.signedIn}
      <p>Sign in to see your questions.</p>
      <a class="lk-btn wide" href="/signin">Sign in</a>
    {:else if data.down}
      <p class="box" role="alert">Your questions could not be loaded. Open this page again in a moment.</p>
    {:else}
      <p class="lede">{waiting.length} of 3 waiting. One at a time with each kind of professional.</p>
      <a class="lk-btn wide" href="/ask-expert">Ask a new question</a>

      <section aria-labelledby="w-h">
        <h2 id="w-h">Waiting for an answer</h2>
        {#if waiting.length === 0}<p class="small" data-empty="waiting">No question is waiting.</p>
        {:else}
          <ul>{#each waiting as q (q.id)}<li><a href="/ask-expert/{q.id}"><b>To {q.expert ?? 'a professional who has left MCSA'}</b><small>{KIND_NAME[q.type] ?? 'Professional'} · asked {when(q.askedAt)}</small></a></li>{/each}</ul>
        {/if}
      </section>
      <section aria-labelledby="a-h">
        <h2 id="a-h">Answered</h2>
        {#if answered.length === 0}<p class="small" data-empty="answered">No answers yet.</p>
        {:else}
          <ul>{#each answered as q (q.id)}<li><a href="/ask-expert/{q.id}"><b>Answer from {q.expert ?? 'a professional who has left MCSA'}</b><small>{KIND_NAME[q.type] ?? 'Professional'} · asked {when(q.askedAt)}</small></a></li>{/each}</ul>
        {/if}
      </section>

      {#if data.agreed}
        <section aria-labelledby="y-h">
          <h2 id="y-h">Your yes</h2>
          <p class="small">You said yes to a professional you pick opening your questions. You can take that back. Then nobody can open your questions, the ones with no answer yet are taken back, and you still see the answers you have here. You can say yes again when you next ask.</p>
          <form method="POST" action="?/stop"><button type="submit" class="lk-btn ghost wide">Take back my yes and my waiting questions</button></form>
        </section>
      {/if}
    {/if}
    <a class="quiet" href="/profile/pros">Back to my pros and bookings</a>
  </main>
</LookPage>

<style>
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  section { display: flex; flex-direction: column; gap: 8px; }
  h2 { margin: 6px 0 0; font-size: calc(17px * var(--lk-a)); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li a { display: flex; flex-direction: column; gap: 3px; min-height: 48px; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-decoration: none; overflow-wrap: anywhere; }
  li small, .small { color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .box { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
