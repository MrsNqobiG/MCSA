<!-- MJ-13 Delete your post. F1 (22 Dec 2026): real, DELETE /api/posts/[id]. It says deleted only once the server did it.
     The rule about a copy held for a review is told to every man BEFORE he deletes, never "yours was held": that would tell
     him he has been reported. ⟦LAWYER: the hold and its wording⟧
     G111 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import { loadPost, removePost, whyNot, type Loaded } from '$lib/post-client';

  const copy = POSTS_RALLY_WINS.mj13;
  const id = page.params.id ?? '';
  let got = $state<Loaded | null>(null);
  const post = $derived(got?.state === 'ok' ? got.post : null);
  const word = $derived(post?.parentId ? 'reply' : 'post');
  let confirmOpen = $state(false);
  let busy = $state(false);
  let errorText = $state('');
  let unsure = false; // the last try got no answer: "not here" now means that one worked
  let done = $state(false);

  async function load() { got = null; got = await loadPost(fetch, id); }
  onMount(() => { void load(); });

  async function doDelete() {
    if (busy) return;
    busy = true;
    errorText = '';
    const r = await removePost(fetch, id);
    busy = false;
    if (r.ok || (r.reason === 'not_found' && unsure)) done = true;
    else { unsure = r.reason === 'offline'; errorText = whyNot('Nothing was deleted.', r.reason); }
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="del-post lk-open" data-screen-code="MJ-13" data-state={done ? 'done' : (got?.state ?? 'loading')}>
    {#if done}
      <h1>Deleted</h1>
      <div role="status">
        <p>{copy.deletedHeadline}</p>
      </div>
      <a class="lk-btn wide" href={post?.parentId ? `/posts/${post.parentId}` : '/?screen=home'}>{post?.parentId ? 'Back to the post' : 'Back to Majita'}</a>
    {:else if post?.mine}
      <h1>Delete this {word}?</h1>
      <p class="lede">{copy.lead}</p>
      <section class="panel">
        <blockquote>{post.body}</blockquote>
        <p class="meta">{copy.safetyNote}</p>
        {#if errorText}<p class="err" role="alert">{errorText}</p>{/if}
        <button type="button" class="lk-btn wide" data-action="mj13.delete" disabled={busy} onclick={() => (confirmOpen = true)}>{busy ? 'Deleting…' : `Delete ${word}`}</button>
        <a class="lk-btn ghost wide" href="/posts/{post.parentId ?? id}">Keep my {word}</a>
      </section>
    {:else if post}
      <h1>Delete a post</h1>
      <p role="status">Only the man who wrote it can delete it. If it breaks a rule, report it.</p>
      <a class="lk-btn wide" href="/posts/{post.parentId ?? id}">Back to the post</a>
    {:else}
      <h1>Delete a post</h1>
      <PageState state={got?.state ?? 'loading'} what="your post" gone="This post is no longer here." retry={load}/>
    {/if}
  </main>
</LookPage>

<ConfirmDialog bind:open={confirmOpen} title={`Delete your ${word}?`} description={copy.confirmDesc} confirm={`Delete ${word}`} cancel={`Keep my ${word}`} onconfirm={doDelete}/>

<style>
  .del-post { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel {  display: flex; flex-direction: column; gap: 12px; }
  /* his own words are the strong thing here, as on the rally pages */
  blockquote { margin: 0; padding: 20px 0; border: 1px solid var(--lk-hair); border-width: 1px 0; font: 500 min(calc(24px * var(--lk-a)), 10.5vw) / 1.22 var(--lk-display); font-synthesis: none; white-space: pre-wrap; overflow-wrap: anywhere; }
  .del-post > p[role='status'], [role='status'] > p { margin: 0; font: 500 min(calc(24px * var(--lk-a)), 10.5vw) / 1.22 var(--lk-display); font-synthesis: none; overflow-wrap: anywhere; }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
</style>
