<!-- ON-21 Ask the brothers for a new avatar, and ON-23 how it ended. F199 (25 Dec 2026): real, /api/avatar/ask. No words are asked of him, so
     there is nothing to check or to keep. Making a picture is not available: it says so BEFORE he asks. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';
  import { loadPublicFace } from '$lib/progress-client';
  import { whyNot } from '$lib/post-client';
  import { send } from '$lib/recovered-client';
  import { loadMine } from '$lib/avatar-vote-client';

  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null), face = $state<{ src: string } | null>(null);
  let busy = $state(false), error = $state(''), said = $state(''), sure = $state(false), title = $state<HTMLElement>();
  const mine = $derived(got?.state === 'ok' ? got.mine : null);
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Johannesburg' });
  async function load(quiet = false) { if (!quiet) got = null; got = await loadMine(fetch); }
  onMount(async () => {
    void load();
    const f = await loadPublicFace(fetch);
    if (f.state === 'ok') face = { src: presetSrc(f.face.avatarRecipe) ?? stockAvatar(f.face.handle) };
  });
  async function act(method: 'POST' | 'DELETE', done: string, failed: string) {
    if (busy) return;
    busy = true; error = said = '';
    const r = await send(fetch, method, '/api/avatar/ask');
    busy = false;
    // "already" and "not found" mean this page is behind: the server's own state is shown, not an error
    if (!r.ok && r.reason !== 'already' && r.reason !== 'not_found') { error = r.reason === 'forbidden' ? 'Only a member can ask. You are signed in as staff.' : whyNot(failed, r.reason); return; }
    if (r.ok) said = done;
    await load(true); await tick(); title?.focus();
  }
</script>

<svelte:head><title>Ask for a new avatar · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main data-screen-code={mine?.state === 'yes' || mine?.state === 'not_this_time' ? 'ON-23' : 'ON-21'} data-state={mine?.state ?? got?.state ?? 'loading'}>
    <h1 tabindex="-1" bind:this={title}>{mine?.state === 'yes' ? 'The brothers said yes' : mine?.state === 'not_this_time' ? 'Not this time' : mine?.state === 'open' ? 'You asked the brothers' : 'Ask the brothers for a new avatar'}</h1>
    {#if face}<img src={face.src} alt="Your avatar now" width="104" height="104"/>{/if}
    {#if said}<p role="status"><strong>{said}</strong></p>{/if}
    {#if error}<p role="alert"><strong>{error}</strong></p>{/if}
    {#if mine}
      {#if mine.state === 'yes'}
        <p>One new avatar is yours to make.</p>
        {#if !mine.canMakeOne}<p>We can't make one for you yet. Your yes is kept until we can. Until then you can pick a ready-made one: that doesn't use up your yes.</p>{/if}
        <a class="lk-btn wide" href="/avatar/gallery?from=avatar">Open the gallery</a>
      {:else if mine.state === 'open'}
        <p>It is open until {day(mine.closesAt ?? '')}. We tell you when it ends. You won't see who said yes, or how many.</p>
        <button type="button" class="lk-btn ghost wide" aria-disabled={busy} onclick={() => (sure = true)}>Take it back</button>
        <a class="lk-btn ghost wide" href="/avatar/gallery?from=avatar">Pick a ready-made one</a>
      {:else}
        {#if mine.state === 'not_this_time'}<p>Your last ask has ended. That happens, and it says nothing about you. The ready-made gallery is always open, and you can ask again.</p>{/if}
        <p>Other members see your avatar and your handle, and can say yes. If {mine.yesNeeded} different men say yes within {mine.days} days, one new avatar is yours to make. Nobody can say no.</p>
        {#if !mine.canMakeOne}<p class="note"><strong>We can't make new avatars yet.</strong> You can ask now, and a yes is kept until we can. You can pick a ready-made one today.</p>{/if}
        <button type="button" class="lk-btn wide" aria-disabled={busy} onclick={() => act('POST', 'Asked. The brothers can see it now.', 'You have not asked yet.')}>{busy ? 'One moment…' : 'Ask the brothers'}</button>
        <a class="lk-btn ghost wide" href="/avatar/gallery?from=avatar">Pick a ready-made one</a>
      {/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your ask" retry={() => load()}/>
    {/if}
    <a class="quiet" href="/avatar/votes">Men who are asking now</a>
    <a class="quiet" href="/profile/avatar">Back to my avatar</a>
  </main>
</LookPage>

<ConfirmDialog bind:open={sure} title="Take it back?" description="The yeses you have so far go with it. If you ask again, it starts from the beginning." confirm="Take it back" cancel="Leave it open" onconfirm={() => act('DELETE', 'Taken back. Nobody sees it any more.', 'It is still open.')}/>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  img { border-radius: 50%; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .note { padding-top: 12px; border-top: 1px solid var(--t-line); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font-weight: 700; font-size: calc(15px * var(--lk-a)); text-decoration: underline; }
</style>
