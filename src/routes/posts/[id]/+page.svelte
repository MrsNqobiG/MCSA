<!-- Batch 06 · N8 Post detail + thread [D] (mounts MJ-10, MJ-11, and N9 sheets).
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast, Icon).
     Reaction counts stay hidden by default (Δ133); replies closed on heavy-words/sensitive posts;
     deterministic heavy-words pre-sort on reply composer.
     Reviewed 19 Dec: this page shows demo posts only (no post store is read). Block opens the real N10 block confirm and
     Report goes through ReportSheet to the real POST /api/reports (a demo post id is refused there, and the sheet says
     so). Replies, reactions and save here are NOT sent — a reply that never reaches the server also never reaches its lexicon pre-sort and review queue, so
     every action says plainly that nothing was sent, and points to the real feed for real posts. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import PostActionsSheet from '$lib/components/PostActionsSheet.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { POSTS_RALLY_WINS, validatePostEdit } from '$lib/posts-rally-wins.js';

  type LocalReply = { id: string; handle: string; at: string; body: string };

  let { data } = $props();
  const post = $derived(data.post);
  const copy = POSTS_RALLY_WINS.n8;
  const icon16 = { size: 16 };

  const isOwn = $derived(page.url.searchParams.get('mine') === '1');
  const lockedByQuery = $derived(page.url.searchParams.get('locked') === '1');
  const repliesLockedBySafety = $derived(post.repliesLocked || lockedByQuery);

  let saved = $state(false);
  let respected = $state(false);
  let solidarity = $state(false);
  let repliesClosedByAuthor = $state(false);
  let open = $state(false);
  let activeSheet: 'none' | 'actions' | 'report' = $state('none');
  let value = $state('');
  let replyError = $state('');
  let addedReplies: LocalReply[] = $state([]);

  const repliesClosed = $derived(repliesLockedBySafety || repliesClosedByAuthor);
  const allReplies = $derived([...post.replies, ...addedReplies]);
  // his words leave the box when he sends, but the way to help stays on the page
  let heavySent = $state(false);
  const heavyReply = $derived(heavySent || hasHeavyWordsInText(value));

  const replyFieldProps = $derived({
    name: 'replyBody',
    label: copy.replyLabel,
    hint: copy.replyHint,
    multiline: true,
    maxlength: POSTS_RALLY_WINS.maxPostLength,
    error: replyError || undefined
  });

  function openActions() {
    activeSheet = 'actions';
    open = true;
  }

  function openReport() {
    activeSheet = 'report';
    open = true;
  }

  function toggleSaved() {
    saved = !saved;
    toast(saved ? 'Demo only: marked on this page, not saved.' : 'Unmarked.', { kind: 'info' });
  }

  function toggleReplies() {
    repliesClosedByAuthor = !repliesClosedByAuthor;
    toast('Demo only: this changes this page, not the real post.', { kind: 'info' });
  }

  // Block goes to the real N10 block confirm (POST /api/dm { block, on: true }); it says "blocked" only on a server ok.
  function blockAuthor() {
    void goto(`/safety/block?handle=${encodeURIComponent(post.handle)}`);
  }

  // ReportSheet calls this only after POST /api/reports answered ok. A demo post id is not a real post, so the server
  // refuses it and the sheet shows that failure itself.
  function onReportSubmitted() {
    toast('Report sent to the moderators. Nobody is told who reported.', { kind: 'info' });
  }

  async function copyLink() {
    const href = typeof window !== 'undefined' ? window.location.href : `/posts/${post.id}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(href);
      }
    } catch {
      // Ignore clipboard failure
    }
    toast('Link copied.', { kind: 'info' });
  }

  const actionsSheetProps = $derived({
    postId: post.id,
    authorHandle: post.handle,
    isOwn,
    saved,
    repliesLockedBySafety,
    repliesClosed: repliesClosedByAuthor,
    onToggleSave: toggleSaved,
    onToggleReplies: toggleReplies,
    onOpenReport: openReport,
    onBlockAuthor: blockAuthor,
    onCopyLink: copyLink
  });

  const reportSheetProps = $derived({
    kind: 'post' as const,
    ref: post.id,
    targetHandle: post.handle,
    onSubmitted: onReportSubmitted
  });

  function postReply(event: SubmitEvent) {
    event.preventDefault();
    replyError = '';
    const check = validatePostEdit({ body: value });
    if (!check.ok) {
      replyError =
        check.reason === 'too_long'
          ? `Keep your reply under ${POSTS_RALLY_WINS.maxPostLength} characters.`
          : 'Write a short reply before posting.';
      return;
    }
    addedReplies = [
      ...addedReplies,
      { id: `r-${addedReplies.length + 1}`, handle: 'You', at: 'Demo, not sent', body: check.body }
    ];
    heavySent ||= hasHeavyWordsInText(check.body);
    value = '';
    toast('Demo only: shown on this page, not posted.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{post.room} · {copy.title}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="post-detail" data-screen-code="N8" data-replies-closed={repliesClosed ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>

      <article class="panel">
        <header class="post-head">
          <div>
            <h1 class="author">@{post.handle}</h1>
            <p class="meta">{post.role} · {post.room} · {post.at}{#if post.edited} · Edited{/if}</p>
          </div>
          <button
            type="button"
            class="lk-btn sm ghost"
            data-action="n8.more"
            aria-label={copy.moreLabel}
            onclick={openActions}
          >
            <Icon name="sliders-horizontal" {...icon16}/> <span>{copy.moreLabel}</span>
          </button>
        </header>

        <p class="body">{post.body}</p>

        <div class="bar">
          <button
            type="button"
            class="chip"
            aria-pressed={respected}
            onclick={() => (respected = !respected)}
          >
            <Icon name="flame" {...icon16}/> <span>{copy.respectLabel}</span>
          </button>
          <button
            type="button"
            class="chip"
            aria-pressed={solidarity}
            onclick={() => (solidarity = !solidarity)}
          >
            <Icon name="heart-handshake" {...icon16}/> <span>{copy.solidarityLabel}</span>
          </button>
          <button
            type="button"
            class="chip"
            aria-pressed={saved}
            onclick={toggleSaved}
          >
            <Icon name="bookmark" {...icon16}/> <span>{saved ? copy.savedLabel : copy.saveLabel}</span>
          </button>
          <a class="chip" href="/rally/request?handle={encodeURIComponent(post.handle)}">
            <Icon name="megaphone" {...icon16}/> <span>{copy.rallyLabel}</span>
          </a>
        </div>
      </article>

      <section class="panel" aria-labelledby="n8-replies-h">
        <h2 id="n8-replies-h">Replies</h2>

        {#if repliesClosed}
          <p class="notice" role="note" data-replies-locked="true">{copy.repliesClosedNote}</p>
        {:else}
          {#if allReplies.length === 0}
            <p class="meta">No replies yet. Be the first brother to respond.</p>
          {:else}
            <ol class="replies">
              {#each allReplies as rep (rep.id)}
                <li class="rep-item">
                  <p class="who">@{rep.handle} · {rep.at}</p>
                  <p class="rep-body">{rep.body}</p>
                </li>
              {/each}
            </ol>
          {/if}

          <form class="lk-form" onsubmit={postReply} novalidate>
            <Field bind:value {...replyFieldProps}/>

            {#if heavyReply}
              <aside class="heavy-offer" data-plain="" aria-label="Help is available">
                <p>Those words sound heavy. Your reply is not blocked — and real human help is one tap away.</p>
                <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
              </aside>
            {/if}

            <button type="submit" class="lk-btn wide" disabled={!mounted}>{copy.replySendLabel} (demo)</button>
          </form>
        {/if}
      </section>

      <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

{#if activeSheet === 'actions'}
  <PostActionsSheet bind:open {...actionsSheetProps}/>
{/if}

{#if activeSheet === 'report'}
  <ReportSheet bind:open {...reportSheetProps}/>
{/if}
<Toaster/>

<style>
  .post-detail { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .post-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .post-head button { display: inline-flex; align-items: center; gap: 6px; }
  .author { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); }
  .body { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.55; color: var(--t-text); }
  .bar { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: none; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  :global(.lk-page) a.chip { color: var(--t-text); } /* the global .lk-page link colour would paint a link chip ember on wash (4.34:1) */
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .replies { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .rep-item { padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; flex-direction: column; gap: 4px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); font-weight: 700; color: var(--t-muted); }
  .rep-body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
</style>
