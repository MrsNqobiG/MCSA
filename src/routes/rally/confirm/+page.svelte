<!-- MJ-16 "Brothers want to back you". F6 (22 Dec 2026): real, POST /api/rally/[post]/answer. ?post=<id>, his own post only. Yes and
     Not now weigh the same; nobody is told what he answered. A moderator opens the words after his yes (rally.ts). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import { answerRally, loadPost, whyNot, type Loaded } from '$lib/post-client';

  const copy = POSTS_RALLY_WINS.mj16;
  let got = $state<Loaded | null>(null);
  let busy = $state(false), error = $state('');
  const id = $derived(page.url.searchParams.get('post') ?? '');
  const post = $derived(got?.state === 'ok' ? got.post : null);
  const rally = $derived(post?.own?.rally ?? null);
  async function load() {
    got = null;
    const r: Loaded = id ? await loadPost(fetch, id) : { state: 'not_found' };
    got = r.state === 'ok' && !r.post.own ? { state: 'not_found' } : r; // another man's post: nothing here is his to answer
  }
  onMount(() => { void load(); });
  async function answer(yes: boolean) {
    if (!post?.own || busy) return;
    busy = true; error = '';
    const r = await answerRally(fetch, post.id, yes);
    if (r.ok) got = { state: 'ok', post: { ...post, own: { ...post.own, rally: { asked: true, answer: yes ? 'yes' : 'no' } } } };
    else error = whyNot('Your answer was not saved.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="rally-conf" data-screen-code="MJ-16" data-state={got?.state ?? 'loading'} data-answer={rally?.answer ?? 'none'}>
    <h1>{copy.title}</h1>
    {#if post && rally}
      <p class="lede">{copy.lead}</p>
      <section class="panel" aria-label="Your post"><p class="words">{post.body}</p></section>
      {#if !rally.asked}
        <p class="panel" role="status">{post.rallyOpen ? 'The rally is open. Majita can see it on the feed.' : 'There is nothing to answer on this post now.'}</p>
      {:else}
        <div aria-live="polite">{#if rally.answer}<div class="panel"><p><strong>{rally.answer === 'yes' ? copy.saidYes : copy.saidNo}</strong></p><p>{copy.change}</p></div>{/if}</div>
        {#if error}<p class="err" role="alert">{error}</p>{/if}
        <div class="pair">
          <button type="button" class="lk-btn ghost wide" data-action="mj16.yes" aria-pressed={rally.answer === 'yes'} disabled={busy} onclick={() => answer(true)}>{copy.yesLabel}</button>
          <button type="button" class="lk-btn ghost wide" data-action="mj16.no" aria-pressed={rally.answer === 'no'} disabled={busy} onclick={() => answer(false)}>{copy.noLabel}</button>
        </div>
      {/if}
      <a class="lk-btn ghost wide" href="/posts/{post.id}">Back to your post</a>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this question" retry={load}/>
    {/if}
  </main>
</LookPage>

<style>
  .rally-conf { display: flex; flex-direction: column; gap: var(--rel-md); }
  .rally-conf > [aria-live]:empty { display: none; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: var(--rel-sm); }
  .pair [aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--t-text); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .words { white-space: pre-wrap; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
</style>
