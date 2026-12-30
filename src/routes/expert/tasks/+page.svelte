<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<!-- PR-50 (F360) the way in. ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Tasks you set</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-50">
  <h1>Tasks you set</h1>
  <p>A small step for a man in your care. He decides: it only counts once he says yes, and he can drop it any time.</p>
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.men.length}
    <ul class="plain">{#each data.men as m (m.man)}<li><a class="back" href="/expert/tasks/{m.man}">{m.handle}</a><p>{m.tasks ? `${m.tasks} from you` : 'None from you'}{m.waits ? `. ${m.waits} done, for you to confirm` : ''}</p></li>{/each}</ul>
  {:else}<p>Nobody is in your care now. A man shows here once you confirm a session with him, and for {data.days} days after it.</p>{/if}
  <a class="back" href="/expert/bookings">Your sessions and requests</a>
  <a class="back" href="/expert">Back to your page</a>
</main>

<style>
  .plain-page ul.plain { gap: 0; }
  .plain-page ul.plain li { border-top: 1px solid var(--line); padding: 8px 0 12px; }
</style>
