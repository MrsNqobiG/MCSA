<!-- MJ-12 Change your words. F1 (22 Dec 2026): real, PATCH /api/posts/[id]. For a short time after posting; the post is
     then marked Edited, and the earlier words are kept for him and staff moderators only (src/lib/server/one-post.ts).
     His typing is never lost to an error. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import { loadPost, editWords, whyNot, type Loaded } from '$lib/post-client';

  const copy = POSTS_RALLY_WINS.mj12;
  const id = page.params.id ?? '';
  let got = $state<Loaded | null>(null);
  const post = $derived(got?.state === 'ok' ? got.post : null);
  const word = $derived(post?.parentId ? 'reply' : 'post');
  const back = $derived(`/posts/${post?.parentId ?? id}`);
  let value = $state('');
  let errorText = $state('');
  let busy = $state(false);
  let done = $state<'' | 'changed' | 'same'>('');

  async function load() {
    got = null;
    got = await loadPost(fetch, id);
    if (got.state === 'ok') value = got.post.body;
  }
  onMount(() => { void load(); });

  async function saveIt(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    errorText = '';
    if (!value.trim()) { errorText = `Your ${word} needs some words. To take it down, delete it instead.`; return; }
    busy = true;
    const r = await editWords(fetch, id, value);
    busy = false;
    if (r.ok) done = r.body.changed === true ? 'changed' : 'same';
    else errorText = whyNot('Not saved.', r.reason);
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="edit-post" data-screen-code="MJ-12" data-state={done ? 'done' : (got?.state ?? 'loading')}>
    <h1>Edit your {word}</h1>
    {#if done}
      <p role="status">{done === 'changed' ? `Saved. Your ${word} now shows your new words, marked Edited.` : 'Nothing changed: those are the words you already had.'}</p>
      <a class="lk-btn wide" href={back}>Back to the post</a>
    {:else if post && !post.mine}
      <p role="status">Only the man who wrote it can change it.</p>
      <a class="lk-btn wide" href={back}>Back to the post</a>
    {:else if post && !post.own?.canEdit}
      <p role="status">{whyNot('', post.rallyOpen ? 'rally_open' : 'window_closed').trim()}</p>
      <a class="lk-btn wide" href={back}>Back to the post</a>
      <a class="lk-btn ghost wide" href="/posts/{id}/delete">Delete it</a>
    {:else if post?.own}
      <p class="lede">{copy.lead} You can change it until {new Date(post.own.editUntil).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}.</p>
      <form class="lk-form panel" onsubmit={saveIt} novalidate>
        <Field bind:value name="postBody" label="Your words" multiline required maxlength={Math.min(POSTS_RALLY_WINS.maxPostLength, post.maxLength)} error={errorText || undefined}/>
        {#if hasHeavyWordsInText(value)}
          <aside class="heavy-offer" data-plain="" aria-label="Help is available">
            <p>{copy.heavyNotice}</p>
            <a class="help-now" href="/help" data-sveltekit-reload>Open the help card</a>
          </aside>
        {/if}
        <button type="submit" class="lk-btn wide" disabled={busy}>{busy ? 'Saving…' : copy.saveLabel}</button>
        <a class="lk-btn ghost wide" href={back}>{copy.cancelLabel}</a>
      </form>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your post" gone="This post is no longer here." retry={load}/>
    {/if}
  </main>
</LookPage>

<style>
  .edit-post { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
