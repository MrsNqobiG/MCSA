<!-- MJ-12 Change your words. F1 (22 Dec 2026): real, PATCH /api/posts/[id]. For a short time after posting; the post is
     then marked Edited, and the earlier words are kept for him and staff moderators only (src/lib/server/one-post.ts).
     His typing is never lost to an error. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import copy from '../../../../../config/post-edit.v0.json';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import { loadPost, editWords, whyNot, type Loaded } from '$lib/post-client';

  const id = page.params.id ?? '';
  let got = $state<Loaded | null>(null);
  const post = $derived(got?.state === 'ok' ? got.post : null);
  const word = $derived(post?.parentId ? 'reply' : 'post');
  const back = $derived(`/posts/${post?.parentId ?? id}`);
  let value = $state('');
  let was = '';
  let other = $state(''); // X-11: the words that stand there now, from his other phone
  let errorText = $state('');
  let busy = $state(false);
  let done = $state<'' | 'changed' | 'same' | 'held'>('');

  async function load() {
    got = null;
    got = await loadPost(fetch, id);
    if (got.state === 'ok') value = was = got.post.body;
  }
  onMount(() => { void load(); });

  async function saveIt(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    errorText = '';
    if (!value.trim()) { errorText = `Your ${word} needs some words. To take it down, delete it instead.`; return; }
    busy = true;
    const r = await editWords(fetch, id, value, was);
    busy = false;
    if (r.ok) done = r.body.held ? 'held' : r.body.changed === true ? 'changed' : 'same';
    else if (r.reason === 'changed_elsewhere' && typeof r.now === 'string') { other = was = r.now; await tick(); document.getElementById('other-words')?.focus(); }
    else errorText = whyNot('Not saved.', r.reason);
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="edit-post" data-screen-code="MJ-12" data-state={done ? 'done' : (got?.state ?? 'loading')}>
    <h1>Edit your {word}</h1>
    {#if done}
      <HeavyOffer text={value} verb={null}/>
      <p role="status">{done === 'held' ? `Saved. A rule in this room makes your ${word} wait for a person now. Only you can see it for now.` : done === 'changed' ? `Saved. Your ${word} now shows your new words, marked Edited.` : 'Nothing changed: those are the words you already had.'}</p>
      {#if done === 'held'}<a class="lk-btn wide" href="/posts/held">See why it waits</a>{:else}<a class="lk-btn wide" href={back}>Back to the post</a>{/if}
    {:else if post && !post.mine}
      <p role="status">Only the man who wrote it can change it.</p>
      <a class="lk-btn wide" href={back}>Back to the post</a>
    {:else if post && !post.own?.canEdit}
      <p role="status">{whyNot('', post.rallyOpen ? 'rally_open' : 'window_closed').trim()}</p>
      <a class="lk-btn wide" href={back}>Back to the post</a>
      <a class="lk-btn ghost wide" href="/posts/{id}/delete">Delete it</a>
    {:else if post?.own}
      <p class="lede">{copy.lead} You can change it until {new Date(post.own.editUntil).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}.</p>
      {#if other}
        <section class="panel" data-screen-code="X-11">
          <h2 id="other-words" tabindex="-1">Your {word} was changed after you opened this page</h2>
          <p>Maybe on your other phone. Nothing you typed here is saved yet. It says now:</p>
          <blockquote>{other}</blockquote>
          <a class="lk-btn ghost wide" href={back}>Keep these words</a>
        </section>
      {/if}
      <form class="lk-form panel" onsubmit={saveIt} novalidate>
        <Field bind:value name="postBody" label="Your words" multiline required maxlength={Math.min(POSTS_RALLY_WINS.maxPostLength, post.maxLength)} error={errorText || undefined}/>
        <HeavyOffer text={value} verb="save"/>
        <button type="submit" class="lk-btn wide" disabled={busy}>{busy ? 'Saving…' : other ? 'Use my words here instead' : copy.saveLabel}</button>
        <a class="lk-btn ghost wide" href={back}>{copy.cancelLabel}</a>
      </form>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your post" gone="This post is no longer here." retry={load}/>
    {/if}
  </main>
</LookPage>

<style>
  .edit-post { display: flex; flex-direction: column; gap: var(--rel-md); }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  .panel p { margin: 0; }
  blockquote { margin: 0; padding: 12px; background: var(--t-wash); white-space: pre-wrap; overflow-wrap: anywhere; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
</style>
