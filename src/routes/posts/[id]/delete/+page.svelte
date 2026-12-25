<!-- Batch 06 · MJ-13 Delete post [D].
     Built with LookPage and the kit (ConfirmDialog, Toaster, toast). Destructive confirmation (H5).
     Reviewed 19 Dec: there is no delete endpoint yet and this page loads demo posts only. Saying "Post deleted" for
     nothing would make a man believe his words are gone (POPIA: posts deletable by author) — so the result now says
     plainly that nothing was deleted. A real author-delete is listed for the operator / Crisis team. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ConfirmDialog, Toaster, toast } from '$lib/look/kit/index.js';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';

  let { data } = $props();
  const post = $derived(data.post);
  const copy = POSTS_RALLY_WINS.mj13;

  // G54: a tap before this code runs did nothing, so nothing here can be pressed until it works
  let ready = $state(false);
  onMount(() => { ready = true; });
  let confirmOpen = $state(false);
  let deleted = $state(false);

  function doDelete() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      toast(copy.offlineNote, { kind: 'error' });
      return;
    }
    deleted = true;
    toast('Demo only: nothing was deleted.', { kind: 'info' });
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="del-post" data-screen-code="MJ-13" data-deleted={deleted ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if deleted}
      <section class="panel" role="status" aria-live="polite">
        <p><strong>Demo only: nothing was deleted.</strong> Deleting posts is not connected yet.</p>
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else}
      <section class="panel">
        <p class="quote">“{post.body}”</p>
        <p class="meta">{copy.safetyNote}</p>
        <div class="acts">
          <button
            type="button"
            class="lk-btn wide"
            data-action="mj13.delete"
            disabled={!ready}
            onclick={() => (confirmOpen = true)}
          >
            {copy.deleteLabel}
          </button>
          <a class="lk-btn ghost wide" href="/posts/{post.id}?mine=1">{copy.keepLabel}</a>
        </div>
      </section>
    {/if}
  </main>
</LookPage>

<ConfirmDialog bind:open={confirmOpen} cancel={copy.keepLabel} confirm={copy.deleteLabel} description={copy.confirmDesc} onconfirm={doDelete} title={copy.confirmTitle}/>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .del-post { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .quote { margin: 0; padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
