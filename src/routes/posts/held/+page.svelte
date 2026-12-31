<!-- MJ-09 Post held for a moderator. F196 (25 Dec 2026): real, GET /api/posts/held: his own posts a room's fixed rule made wait.
     Never a promised time (H17). Holding a post about anger or harm at home is not built: that is the Crisis builder's to decide.
     ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { editWords, removePost, whyNot } from '$lib/post-client';
  import { read, type Failed } from '$lib/recovered-client';
  import type { MyHeld } from '$lib/server/post-holds';

  const WHY = { link: "It has a web link, and this room's rule is that a person looks at links first.", scam_word: "It has words on this room's list of scam phrases, and a person looks at those first.", burst: 'It says almost the same as many other posts, so a moderator held them all to read them.', linkup: 'It is a link-up for your crew, and a person checks the place before men meet there. You can take it off under Crew link-ups.' };
  let got = $state<{ state: 'ok'; posts: MyHeld[] } | Failed | null>(null), busy = $state(false), said = $state(''), error = $state(''), going = $state<MyHeld | null>(null), sure = $state(false);
  async function load(quiet = false) {
    if (!quiet) got = null;
    const r = await read(fetch, '/api/posts/held');
    got = r.state === 'ok' ? { state: 'ok', posts: r.body.posts as MyHeld[] } : r;
  }
  onMount(() => { void load(); });
  const what = (p: MyHeld) => (p.reply ? 'reply' : 'post');
  async function save(e: SubmitEvent, p: MyHeld) {
    e.preventDefault();
    if (busy) return;
    const words = String(new FormData(e.currentTarget as HTMLFormElement).get('words') ?? '');
    if (!words.trim()) { error = `Your ${what(p)} needs some words. To take it down, delete it.`; return; }
    busy = true; error = said = '';
    const r = await editWords(fetch, p.postId, words, p.words);
    busy = false;
    if (!r.ok && r.reason === 'changed_elsewhere') { // X-11: what stands is shown above his box, and what he typed stays in it
      await load(true); error = 'Not saved. These words were changed after you opened this page, maybe on your other phone. What they say now is above the box. Save again to use the words in the box instead.'; return;
    }
    if (!r.ok) { error = whyNot('Not saved.', r.reason); return; }
    said = r.body.changed === true ? `Saved. Your ${what(p)} still waits for a person, with your new words.` : 'Nothing changed: those are the words you already had.';
    await load(true);
  }
  async function remove() {
    const p = going;
    if (!p || busy) return;
    busy = true; error = said = '';
    const r = await removePost(fetch, p.postId);
    busy = false;
    if (!r.ok && r.reason !== 'not_found') { error = whyNot('Nothing was deleted.', r.reason); return; }
    said = r.ok ? `Your ${what(p)} is deleted.` : `That ${what(p)} is not here any more.`;
    await load(true);
  }
</script>

<svelte:head><title>Waiting for a person · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="held lk-open" data-screen-code="MJ-09" data-state={got?.state ?? 'loading'}>
    <h1>Waiting for a person</h1>
    <p class="lede">A fixed rule in the room made these wait. It is not AI, and it never removes anything. A moderator reads each one and decides. We tell you when he has.</p>
    {#if said}<p role="status"><strong>{said}</strong></p>{/if}
    {#if error}<p role="alert"><strong>{error}</strong></p>{/if}
    {#if got?.state === 'ok'}
      {#if got.posts.length}
        <ul aria-label="Your posts that are waiting">
          {#each got.posts as p, i (p.postId)}
            <li data-held={p.kind}>
              <h2>{p.reply ? 'Reply' : 'Post'} in {p.room}</h2>
              <blockquote>{p.words}</blockquote>
              <p>{WHY[p.kind]}</p>
              <p class="meta">Only you and the moderators can see it for now.</p>
              {#if p.canEdit}
                <details>
                  <summary>Change the words of number {i + 1}</summary>
                  <form onsubmit={(e) => save(e, p)}>
                    <label for="w-{p.postId}">Your words</label>
                    <textarea id="w-{p.postId}" name="words" rows="4" maxlength="5000" defaultValue={p.words}></textarea>
                    <button class="lk-btn wide" aria-disabled={busy}>{busy ? 'One moment…' : 'Save my words'}</button>
                  </form>
                </details>
              {/if}
              <button type="button" class="lk-btn ghost wide" aria-label="Delete {what(p)} number {i + 1}" onclick={() => { going = p; sure = true; }}>Delete {what(p)}</button>
            </li>
          {/each}
        </ul>
      {:else}<EmptyState icon="check" text="Nothing of yours is waiting."/>{/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your posts that are waiting" retry={() => load()}/>
    {/if}
    <a class="lk-btn ghost wide" href="/messages/notices">Staff notices</a>
    <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>

<ConfirmDialog bind:open={sure} title="Delete it?" description="It goes now, and no moderator needs to look at it. You can't get it back." confirm="Delete it" cancel="Keep it" onconfirm={remove}/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .held { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0; border: 1px solid var(--lk-hair); border-width: 1px 0; display: flex; flex-direction: column; gap: 10px; }
  .headline { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.2 var(--lk-display); color: var(--t-text); }
  .meta { margin: 0; display: flex; align-items: flex-start; gap: 6px; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .status { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 700; }
  ul { list-style: none; margin: 0; padding: 0; }
  blockquote { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: calc(16px * var(--lk-a)); line-height: 1.5; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  textarea { width: 100%; box-sizing: border-box; padding: 12px; font: inherit; font-size: calc(16px * var(--lk-a)); color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); }
</style>
