<!-- HP-21 Question sent. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ Says "sent" only for a question the store really holds.
     No waiting time is promised: how long an answer may take is not decided (src/lib/server/ask-expert.ts). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { KIND_NAME, when } from '$lib/ask-labels.js';
  let { data } = $props();
</script>

<svelte:head><title>Question sent · Ask an expert</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-21" data-sent={data.q ? 'yes' : 'no'}>
    {#if data.q}
      <h1>Question sent</h1>
      <p class="box" role="status">Sent to {data.q.expert ?? 'the professional you picked'} ({KIND_NAME[data.q.type] ?? 'professional'}) on {when(data.q.askedAt)}.</p>
      {#if data.q.answered}
        <p>It has been answered.</p>
        <a class="lk-btn wide" href="/ask-expert/{data.q.id}">Read the answer</a>
      {:else}
        <p>You get a notice in MCSA when it is answered. We can't say how soon that will be.</p>
        <p><b>If you need someone now, don't wait for this.</b></p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
        <a class="lk-btn ghost wide" href="/ask-expert/{data.q.id}">See my question, or take it back</a>
      {/if}
    {:else}
      <h1>Ask an expert</h1>
      {#if !data.signedIn}
        <p>Sign in to see your questions.</p>
        <a class="lk-btn wide" href="/signin">Sign in</a>
      {:else if data.down}
        <p class="box" role="alert">We could not check your question just now. Open My questions in a moment: if it is listed there, it was sent.</p>
      {:else}
        <p class="box" role="status">No question of yours is here. If you just sent one, look in My questions: if it is not listed there, it was not sent.</p>
      {/if}
    {/if}
    {#if data.signedIn}<a class="quiet" href="/ask-expert/mine">See my questions</a>{/if}
  </main>
</LookPage>

<style>
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .box { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
