<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { MAX_LETTERS, when } from '$lib/ask-labels.js';
  let { data, form } = $props();
</script>

<!-- PR-21 Answer a question. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ (what to do when a question shows danger is not
     decided: the page says only what exists, the numbers and the on-call desk). Plain; server-only (csr = false). -->
<svelte:head><title>Answer a question</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-21">
  <h1>Answer a question</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form?.sent}
    <p class="box" role="status">Answer sent. He gets a notice. It can't be changed.</p>
  {:else if data.down}
    <p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.askedAt}
    <p class="box" role="status">There is no question you can open here. He may have taken it back, or it is already answered.</p>
  {:else}
    <p>Asked {when(data.askedAt)}. You don't see who asked.</p>
    {#if form?.question}
      <h2>His question</h2>
      <p class="msg" data-question>{form.question}</p>
    {:else}
      <form method="POST" action="?/open">
        <p>Opening it is counted and written down. You don't need to give a reason.</p>
        <button>Open the question</button>
      </form>
    {/if}
    {#if form?.question || form?.text !== undefined}
      <form method="POST" action="?/answer" class="fields">
        <label>Your answer<textarea name="text" rows="8" maxlength={MAX_LETTERS} required>{form?.text ?? ''}</textarea></label>
        <p>One answer. Once sent it can't be changed, and he can't reply. This is not a way to reach him now: if he may be in danger, tell him plainly to call the help numbers.</p>
        <button>Send answer</button>
      </form>
    {/if}
  {/if}
  <a class="back" href="/expert/questions">Back to questions for you</a>
</main>
