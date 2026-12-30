<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data } = $props();
  const g = $derived(data.got), at = (d: string) => FMT_DATE_TIME.format(new Date(d));
</script>

<!-- PR-32 Edit history received (F227). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>What the post said before</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-32">
  <h1>What the post said before</h1>
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !g}<p>There is nothing to read here. Your time is over, or he deleted his post.</p>
  {:else}
    <p>Sent by {g.from ?? 'a moderator whose account is gone'}. You can read it until {at(g.until)}. It is for you alone: don't pass it on, and don't copy it.</p>
    <p>{g.handle} can see that a professional read something of his.</p>
    <ol class="rows">{#each g.before as b, i (i)}<li data-version><p class="words">{b.body}</p><p>Until he changed it, <time datetime={b.at}>{at(b.at)}</time></p></li>{/each}</ol>
    <h2>As it is now</h2>
    <p class="words">{g.body}</p>
  {/if}
  <a class="back" href="/expert/edits">Back to what you asked for</a>
</main>

<style>
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { padding: 14px 0; border-bottom: 1px solid var(--line); }
</style>
