<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MJ-15 Ask for a rally. F6 (22 Dec 2026): real, POST /api/rally/[post]. ?post=<id>. A moderator gets it at once; the man himself
     is asked first (MJ-16) and what he answers is never shown here. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import { askRally, loadPost, whyNot, type Loaded } from '$lib/post-client';

  const copy = POSTS_RALLY_WINS.mj15;
  let got = $state<Loaded | null>(null);
  let busy = $state(false), error = $state('');
  const id = $derived(page.url.searchParams.get('post') ?? '');
  const post = $derived(got?.state === 'ok' ? got.post : null);
  async function load() { got = null; got = id ? await loadPost(fetch, id) : { state: 'not_found' }; }
  onMount(() => { void load(); });
  async function ask(on: boolean) {
    if (!post || busy) return;
    busy = true; error = '';
    const r = await askRally(fetch, post.id, on);
    if (r.ok) got = { state: 'ok', post: { ...post, rallyAsk: on ? 'asked' : 'can' } };
    else error = whyNot(on ? 'Your request was not sent.' : 'Your request still stands.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="rally-req lk-open" data-screen-code="MJ-15" data-state={got?.state ?? 'loading'} data-rally-ask={post?.rallyAsk}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if post}
      <section class="panel" aria-label="The post">
        <p><strong>{post.mine ? 'Your post' : post.handle}</strong> in {post.roomName}</p>
        <p class="words">{post.body}</p>
      </section>
      <div aria-live="polite" class="panel">
        {#if post.rallyOpen}<p>The rally on this post is already open.</p>
        {:else if post.rallyAsk === 'closed'}<p>There is no rally to ask for on this post. You can still show Respect or Solidarity.</p>
        {:else if post.rallyAsk === 'asked'}<p><strong>{copy.sent}</strong></p><p>{post.mine ? copy.ownRule : copy.sentHim}</p>
        {:else}<p>{post.mine ? copy.ownRule : copy.consentRule}</p>{#if !post.mine}<p>{copy.privacy}</p>{/if}{/if}
      </div>
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      {#if !post.rallyOpen && post.rallyAsk !== 'closed'}
        <button type="button" class={post.rallyAsk === 'asked' ? 'lk-btn ghost wide' : 'lk-btn wide'} data-action="mj15.send" disabled={busy} onclick={() => ask(post.rallyAsk === 'can')}>{busy ? 'Sending…' : post.rallyAsk === 'can' ? copy.sendLabel : 'Take my request back'}</button>
      {/if}
      <a class="go" href="/posts/{post.id}">Back to the post</a>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this post" retry={load}/>
    {/if}
  </main>
</LookPage>

<style>
  .rally-req { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel .words { white-space: pre-wrap; font: 500 min(calc(30px * var(--lk-a)), 11vw) / 1.16 var(--lk-display); font-synthesis: none; }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .go { min-width: 48px; min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-decoration: underline; text-underline-offset: 3px; }
</style>
