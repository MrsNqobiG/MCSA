<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { when } from '$lib/ask-labels.js';
  let { data } = $props();
</script>

<!-- PR-20 Ask an expert inbox. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Questions for you</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-20">
  <h1>Questions for you</h1>
  <p>Men who picked you to answer one question in writing. You answer each once; it is not a chat. Each time you open a question is counted and written down.</p>
  {#if data.down}
    <p class="box" role="alert">The questions could not be loaded. Open this page again in a moment.</p>
  {:else if data.list.length === 0}
    <p class="box" role="status" data-empty>No question is waiting for you.</p>
  {:else}
    <p>{data.list.length} waiting, oldest first.</p>
    <ul class="plain">
      {#each data.list as q, i (q.id)}<li><a class="back" href="/expert/questions/{q.id}">Question {i + 1}, asked {when(q.askedAt)}</a></li>{/each}
    </ul>
  {/if}
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>
