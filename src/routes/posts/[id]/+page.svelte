<!-- N8 One post and its replies, with the MJ-10 / MJ-11 sheet and the N9 report sheet. F1 (22 Dec 2026): real, from
     GET /api/posts/[id]; every action says done only once the server said so. Reaction counts are the author's alone
     (operator, 25 Oct). Replies closed looks the same to a reader whatever the reason (src/lib/server/one-post.ts). -->
<script lang="ts">
  import StickerRow from '$lib/look/StickerRow.svelte';
  import ShareCard from '$lib/look/ShareCard.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import PostActionsSheet from '$lib/components/PostActionsSheet.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import KeptWords from '$lib/look/KeptWords.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { POSTS_RALLY_WINS } from '$lib/posts-rally-wins.js';
  import WORDS from '../../../../config/wall-words.v0.json';
  import { noReply, reactJob, saveJob } from '$lib/kept-react';
  import Waiting from '$lib/look/Waiting.svelte';
  import type { Kept } from '$lib/jobs';
  import { markHelpful } from '$lib/walls-client';
  import { loadPost, reply, switchReplies, showCounts, putSticker, react, save, whyNot, ago, type Loaded, type OnePost } from '$lib/post-client';

  const copy = POSTS_RALLY_WINS.n8;
  const id = $derived(page.params.id ?? '');
  let got = $state<Loaded | null>(null);
  const post = $derived(got?.state === 'ok' ? got.post : null);

  let value = $state('');
  let keeper = $state<ReturnType<typeof KeptWords>>(); // F124: an unsent reply stays on his phone, one per post
  let waiting = $state<ReturnType<typeof Waiting>>(); // F514, F516: his Respect, Solidarity or save, when MCSA gave no answer
  /** he took one back: the button turns back too */
  const turnBack = (j: Kept) => { const { kind, on } = JSON.parse(j.fields[0][1]) as { kind?: string; on: boolean }; if (j.no === undefined) set({ [!kind ? 'mySaved' : kind === 'respect' ? 'myRespect' : 'mySolidarity']: !on }); };
  let replyError = $state('');
  let sending = $state(false);
  let busy = $state(''); // the one action waiting for the server, so a double tap sends nothing twice
  let moreBusy = $state(false);
  let open = $state(false);
  let sheet = $state<'actions' | 'report'>('actions');
  /** the post or the reply the sheet is about */
  let about = $state<{ id: string; handle: string; mine: boolean; isPost: boolean; canEdit: boolean } | null>(null);

  async function load() {
    const wanted = id;
    got = null;
    const r = await loadPost(fetch, wanted);
    if (wanted === id) got = r;
  }
  onMount(() => { void load(); });
  let shown = page.params.id;
  $effect(() => { if (id !== shown) { shown = id; value = ''; replyError = ''; void load(); } });

  const set = (change: Partial<OnePost>) => { if (got?.state === 'ok') got.post = { ...got.post, ...change }; };

  async function act(name: string, run: () => Promise<{ ok: boolean; reason?: string }>, done: () => void, failed: string) {
    if (busy) return;
    busy = name;
    const r = await run();
    busy = '';
    if (r.ok) done(); else toast(whyNot(failed, r.reason ?? 'error'), { kind: 'error' });
  }

  function toggleReaction(kind: 'respect' | 'solidarity') {
    if (!post) return;
    const key = kind === 'respect' ? 'myRespect' : 'mySolidarity', on = !post[key], count = kind === 'respect' ? 'respectN' : 'solidarityN';
    void act(kind, async () => {
      const j = reactJob(post.id, kind, on); await waiting?.fresh(j.job);
      const r = await react(fetch, post.id, kind, on);
      return !r.ok && noReply(r.reason) && await waiting?.keepCall(j.what, j.job, j.url, { kind, on }, { fine: 'not_found' }) ? { ok: true } : r; // F514
    }, () => set({ [key]: on, counts: post.counts && { ...post.counts, [count]: post.counts[count] + (on ? 1 : -1) } }), "That didn't save.");
  }
  function sticker(word: string) {
    if (!post) return;
    const s = post.stickers, now = s.mine === word ? null : word;
    void act('sticker', () => putSticker(fetch, post.id, now), () => { set({ stickers: { ...s, mine: now } }); toast(now ? `Sent: ${now}.` : 'Taken back.', { kind: 'done' }); }, "That didn't save.");
  }
  /** F217 (X-21): the line that says what happened carries the way back; going back says so too, and offers nothing more */
  const told = (text: string, undoing: boolean, back: () => void) => undoing ? toast('Undone.', { kind: 'done' }) : toast(text, { kind: 'done', action: { label: 'Undo', run: back } });
  function toggleSaved(undoing = false) {
    if (!post) return;
    const on = !post.mySaved;
    let kept = false;
    void act('save', async () => {
      const j = saveJob(post.id, on); await waiting?.fresh(j.job);
      const r = await save(fetch, post.id, on);
      kept = !r.ok && noReply(r.reason) && !!await waiting?.keepCall(j.what, j.job, j.url, { postId: post.id, on }, { fine: 'not_found' }); // F516
      return kept ? { ok: true } : r;
    }, () => { set({ mySaved: on }); if (!kept) told(on ? `Saved. ${copy.savedLine}` : 'Taken out of your saved posts.', undoing, () => toggleSaved(true)); }, "That didn't save.");
  }
  function toggleReplies(undoing = false) {
    if (!post) return;
    const to = post.replies === 'open' ? 'closed' : 'open';
    void act('replies', () => switchReplies(fetch, post.id, to), () => { set({ replies: to }); told(to === 'closed' ? 'Replies are off.' : 'Replies are on.', undoing, () => toggleReplies(true)); }, 'Nothing changed.');
  }
  function toggleCounts(undoing = false) {
    if (!post?.own) return;
    const own = post.own, on = !own.showCounts;
    void act('counts', () => showCounts(fetch, post.id, on), () => { set({ own: { ...own, showCounts: on } }); told(on ? 'Everyone who sees this post now sees the counts.' : 'Only you see the counts now.', undoing, () => toggleCounts(true)); }, 'Nothing changed.');
  }
  async function sendReply(event: SubmitEvent) {
    event.preventDefault();
    if (!post || sending) return;
    replyError = '';
    const text = value.trim();
    if (!text) { replyError = 'Write a reply first.'; return; }
    sending = true;
    const r = await reply(fetch, post, text, await keeper?.refFor(post.id, text)); // the same reply sent again after a lost answer lands once
    if (r.ok) {
      await keeper?.sent();
      value = '';
      if (r.body.held === true) { toast(String(r.body.message), { kind: 'info' }); sending = false; return; } // F196: a room rule makes it wait
      toast(copy.replySent, { kind: 'done' });
      // his words exactly as the server holds them, wherever they fall in the thread
      const mine = { id: String(r.body.postId), handle: 'You', body: text, createdAt: new Date().toISOString(), edited: false, mine: true, canEdit: true, canMark: false, helpful: false };
      if (!post.more) set({ items: [...post.items, mine] });
      else toast('It is at the end of the replies.', { kind: 'info' });
    } else {
      replyError = whyNot('Your reply was not posted. It is still here.', r.reason);
      if (r.reason === 'replies_closed') set({ replies: 'closed' });
    }
    sending = false;
  }

  async function loadMore() {
    if (!post?.more || moreBusy) return;
    moreBusy = true;
    const r = await loadPost(fetch, post.id, post.more);
    if (r.state === 'ok') {
      const have = new Set(post.items.map((x) => x.id));
      set({ items: [...post.items, ...r.post.items.filter((x) => !have.has(x.id))], more: r.post.more });
    } else toast("Couldn't get more replies. Try again.", { kind: 'error' });
    moreBusy = false;
  }

  function options(target: NonNullable<typeof about>) { about = target; sheet = 'actions'; open = true; }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/posts/${about?.id ?? id}`);
      toast('Link copied. Only a signed-in man who may see it can open it.', { kind: 'done' });
    } catch { toast("Your phone didn't allow copying. Copy the address from the top of the screen.", { kind: 'error' }); }
  }

  async function copyWords() {
    try { await navigator.clipboard.writeText(value); toast('Copied.', { kind: 'done' }); }
    catch { toast("Your phone didn't allow copying. Hold your finger on the words to copy them.", { kind: 'error' }); }
  }

  let mounted = $state(false); // early-tap guard: before this code runs, Send would reload the page and lose his words
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="post-detail" data-screen-code="N8" data-state={got?.state ?? 'loading'}>
    {#if post}
      <article class="panel">
        <header class="post-head">
          <div class="who">
            <h1 class="author">{post.mine ? 'Your post' : post.handle}</h1>
            <p class="meta">{post.roomName} · <time datetime={post.createdAt}>{ago(post.createdAt)}</time>{#if post.edited}{' · Edited'}{/if}</p>
          </div>
          <button type="button" class="dots" data-action="n8.more" aria-label={post.mine ? 'Options for your post' : `Options for ${post.handle}'s post`} onclick={() => options({ id: post.id, handle: post.handle, mine: post.mine, isPost: true, canEdit: !!post.own?.canEdit })}><Icon name="ellipsis" size={22}/></button>
        </header>
        <p class="body">{post.body}</p>
        <ShareCard card={post.card} />
        <div class="bar">
          <button type="button" class="chip" aria-pressed={post.myRespect} data-action="n8.respect" onclick={() => toggleReaction('respect')}><Icon name={post.myRespect ? 'check' : 'flame'} size={16}/> {copy.respectLabel}</button>
          <button type="button" class="chip" aria-pressed={post.mySolidarity} data-action="n8.solidarity" onclick={() => toggleReaction('solidarity')}><Icon name={post.mySolidarity ? 'check' : 'heart-handshake'} size={16}/> {copy.solidarityLabel}</button>
          <button type="button" class="chip" aria-pressed={post.mySaved} data-action="n8.save" onclick={() => toggleSaved()}><Icon name={post.mySaved ? 'check' : 'bookmark'} size={16}/> {post.mySaved ? copy.savedLabel : copy.saveLabel}</button>
          {#if post.rallyOpen}
            <a class="chip" href="/?screen=rally&post={post.id}" data-action="n8.openRally"><Icon name="megaphone" size={16}/> A rally is open. Read it, or write a word</a>
          {:else if post.rallyAsk !== 'closed'}
            <a class="chip" href="/rally/request?post={post.id}" data-action="n8.rally"><Icon name={post.rallyAsk === 'asked' ? 'check' : 'megaphone'} size={16}/> {post.rallyAsk === 'asked' ? 'Rally asked' : copy.rallyLabel}</a>
          {/if}
        </div>
        {#if post.stickers.mine}<p class="meta" data-my-sticker>Your sticker: {post.stickers.mine}</p>{/if}
        {#if post.stickers.can.length}<StickerRow words={post.stickers.can} mine={post.stickers.mine} note="One on each post. Press yours again to take it back." busy={!mounted || busy === 'sticker'} press={sticker} />{/if}
        {#if post.own?.rally.asked}<a class="lk-btn ghost wide" href="/rally/confirm?post={post.id}" data-action="n8.rallyAnswer">{post.own.rally.answer ? 'Your answer about a rally' : 'Brothers want to back you'}</a>{/if}
        {#if post.counts}<p class="meta" data-counts={post.own ? 'own' : 'shown'}>{post.counts.respectN} Respect · {post.counts.solidarityN} Solidarity{#each post.stickers.got as s (s.label)}{' · '}{s.n} “{s.label}”{/each}{#if post.own}{post.own.showCounts ? '. You show these to everyone.' : `. ${copy.ownCounts}`}{/if}</p>{/if}
        {#if post.askEdits}<a class="lk-btn ghost wide" href="/expert/edits?post={post.id}">Ask for the earlier versions</a>{/if}
      </article>

      {#if post.parentId}
        <a class="lk-btn ghost wide" href="/posts/{post.parentId}">See the post this answers</a>
      {:else if !post.rallyOpen}
        <section class="panel" aria-labelledby="n8-replies-h">
          <h2 id="n8-replies-h">Replies</h2>
          {#if post.items.length}
            <ol class="replies">
              {#each post.items as r (r.id)}
                <li class="rep-item">
                  <div class="rep-head">
                    <p class="rep-who">{r.mine ? 'You' : r.handle} · <time datetime={r.createdAt}>{ago(r.createdAt)}</time>{#if r.edited}{' · Edited'}{/if}</p>
                    <button type="button" class="dots" data-action="n8.replyMore" aria-label={r.mine ? 'Options for your reply' : `Options for ${r.handle}'s reply`} onclick={() => options({ id: r.id, handle: r.handle, mine: r.mine, isPost: false, canEdit: r.canEdit })}><Icon name="ellipsis" size={20}/></button>
                  </div>
                  <p class="rep-body">{r.body}</p>
                  {#if r.canMark}<button type="button" class="chip" data-action="n8.helpful" aria-pressed={r.helpful} disabled={busy === r.id} onclick={() => { const on = !r.helpful; void act(r.id, () => markHelpful(fetch, r.id, on), () => { r.helpful = on; }, "That didn't save."); }}><Icon name={r.helpful ? 'check' : 'handshake'} size={16}/> {r.helpful ? WORDS.n97.helpfulDone : WORDS.n97.helpfulLabel}</button>
                  {:else if r.mine && r.helpful}<p class="meta">He says this helped him.</p>{/if}
                </li>
              {/each}
            </ol>
            {#if post.more}<button type="button" class="lk-btn ghost wide" data-action="n8.moreReplies" disabled={moreBusy} onclick={loadMore}>{moreBusy ? 'Getting more…' : 'Show more replies'}</button>{/if}
          {:else}
            <p class="meta">{copy.noReplies}{post.replies === 'open' && !post.mine ? ' Be the first to answer him.' : ''}</p>
          {/if}

          {#if post.replies === 'closed'}
            <p class="notice" role="note" data-replies-locked="true">{post.mine ? 'Replies are closed on your post.' : copy.repliesClosedNote}</p>
            {#if value.trim()}
              <div class="kept" data-kept-words>
                <label for="n8-kept">Your words were not posted. Copy them if you want to keep them.</label>
                <textarea id="n8-kept" readonly {value}></textarea>
                <button type="button" class="lk-btn ghost wide" onclick={copyWords}>Copy my words</button>
              </div>
            {/if}
          {:else}
            <form class="lk-form" onsubmit={sendReply} novalidate>
              <Field bind:value name="replyBody" label={copy.replyLabel} hint={copy.replyHint} multiline maxlength={POSTS_RALLY_WINS.maxPostLength} error={replyError || undefined}/>
              {#key shown}{#if /^[a-z0-9_-]{1,80}$/i.test(shown ?? '')}<KeptWords bind:this={keeper} bind:value box={`reply:${shown}`} max={POSTS_RALLY_WINS.maxPostLength}/>{/if}<HeavyOffer text={value}/>{/key}
              <button type="submit" class="lk-btn wide" disabled={!mounted || sending}>{sending ? 'Posting…' : copy.replySendLabel}</button>
            </form>
          {/if}
        </section>
      {/if}
    {:else}
      <h1>{copy.title}</h1>
      <PageState state={got?.state ?? 'loading'} what="this post" gone="This post isn't here. It may have been deleted, or it's in a room you haven't joined." retry={load}/>
    {/if}
    <p>{#if post?.roomId.startsWith("k-")}<a class="back" href="/crews/{post.roomId}">Back to the crew</a>{:else}<a class="back" href="/?screen=home">Back to Majita</a>{/if}</p>
    {#key id}<Waiting bind:this={waiting} href={'/posts/' + id} words="" back={turnBack} sent={() => void load()} />{/key}
  </main>
</LookPage>

{#if post && about && sheet === 'actions'}
  <PostActionsSheet bind:open postId={about.id} authorHandle={about.handle} isOwn={about.mine} isReply={!about.isPost}
    saved={about.isPost && post.mySaved} repliesLocked={!post.own?.canReopen} repliesClosed={post.replies === 'closed'}
    canEdit={about.canEdit} countsShown={!!post.own?.showCounts} onToggleCounts={about.isPost ? () => toggleCounts() : undefined}
    onToggleSave={about.isPost ? () => toggleSaved() : undefined} onToggleReplies={about.isPost && !post.parentId && !post.rallyOpen ? () => toggleReplies() : undefined}
    onOpenReport={() => { sheet = 'report'; open = true; }}
    onBlockAuthor={() => { void goto(`/safety/block?handle=${encodeURIComponent(about?.handle ?? '')}`); }} onCopyLink={copyLink}/>
{:else if about && sheet === 'report'}
  <ReportSheet bind:open kind="post" ref={about.id} targetHandle={about.handle}/>
{/if}
<Toaster/>

<style>
  .post-detail { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .post-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .who { min-width: 0; }
  .author { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); overflow-wrap: anywhere; }
  .body, .rep-body { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--t-text); }
  .body { font-size: calc(17px * var(--lk-a)); line-height: 1.55; }
  .bar { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 8px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: none; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  :global(.lk-page) a.chip { color: var(--t-text); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .replies { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .rep-item { padding: 10px 0 14px; border-top: 1px solid var(--lk-hair); }
  .rep-item:first-child { border-top: 0; }
  .rep-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .rep-who { margin: 0; min-width: 0; overflow-wrap: anywhere; font-size: calc(13px * var(--lk-a)); font-weight: 700; color: var(--t-muted); }
  .dots { min-width: 48px; min-height: 48px; flex: none; display: inline-flex; align-items: center; justify-content: center; border: 0; background: none; color: var(--t-muted); cursor: pointer; }
  .kept { display: flex; flex-direction: column; gap: 8px; }
  .rep-body { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
