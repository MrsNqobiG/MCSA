<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data } = $props();
</script>

<!-- PR-39 The questions men sent ahead (F387). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Questions for your talk</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-39">
  <h1>Questions for your talk</h1>
  {#if data.down}<p class="box" role="alert">The questions could not be loaded. Open this page again in a moment.</p>
  {:else if !data.talk}<p>There is no talk of yours here that takes questions.</p>
  {:else}
    <p>{data.talk.title}, {WHEN.format(new Date(data.talk.from))}</p>
    {#if data.talk.words.length}
      <p>Answer the subject, not the man. Please don't guess out loud who asked.</p>
      <ol>{#each data.talk.words as w, i (i)}<li>{w}</li>{/each}</ol>
    {:else}<p>No questions yet.</p>{/if}
    {#if data.talk.waiting}<p>{data.talk.waiting} more {data.talk.waiting === 1 ? 'waits' : 'wait'} for a moderator.</p>{/if}
    <p>They are deleted a week after the talk.</p>
  {/if}
  <a class="back" href="/expert/talks">Your live talks</a>
</main>

<style>
  ol { margin: 0; padding-left: 28px; }
  li { padding: 12px 0; border-bottom: 1px solid var(--line); white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
