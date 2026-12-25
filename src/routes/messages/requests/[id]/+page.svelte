<!-- One "Can we talk?" request, for the two men in it. MS-03 for the man asked (operator, 25 Oct, Q38: "Yes, let's talk" is
     the main button, "Not now" beside it, Block and Report behind one link). MS-02 and MS-04 for the man who asked: waiting
     with Withdraw, a yes, or closed. The man who asked
     reads "waiting" until the days run out, then "closed": nothing tells him of a "Not now" or a block. F17 (22 Dec 2026). -->
<script lang="ts">
  import { tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { answerRequest, loadRequest, MET, why, type OneRequest } from '$lib/talk-client';

  const id = $derived(page.params.id ?? '');
  let r = $state<OneRequest | null>(null);
  let busy = $state(false);
  let said = $state('');
  let more = $state(false);
  let reporting = $state(false);
  const q = $derived(r?.state === 'ok' ? r.request : null);

  async function load() { const forId = id, got = await loadRequest(fetch, forId); if (forId === id) r = got; }
  $effect(() => { void id; r = null; said = ''; more = false; void load(); });
  const SAID = { not_now: 'He is not told. If you change your mind in the next days, you can still say yes here.', withdrawn: 'Taken back. He no longer sees it.' };
  async function answer(say: 'yes' | 'not_now' | 'withdrawn') {
    if (busy) return;
    busy = true; said = '';
    const a = await answerRequest(fetch, id, say);
    if (a.ok && say === 'yes' && a.body.threadId) { await goto(`/messages/${a.body.threadId}`); return; }
    if (a.ok || a.reason !== 'offline') await load();
    const words = a.ok && say !== 'yes' ? SAID[say] : a.ok ? '' : why(a.reason);
    said = ''; await tick(); said = words; busy = false; await tick(); document.getElementById('req-said')?.focus();
  }
  async function openMore() { more = !more; await tick(); if (more) document.getElementById('req-more')?.focus(); }
</script>

<svelte:head><title>Can we talk? · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="req" data-screen-code={q ? (q.mine ? (q.state === 'waiting' ? 'MS-02' : 'MS-04') : 'MS-03') : 'MS-03'} data-state={q?.state ?? r?.state ?? 'loading'}>
  <h1>Can we talk?</h1>
  <HeavyOffer />
  <p id="req-said" class="said" role="status" tabindex="-1">{said}</p>
  {#if !q}<PageState state={r?.state ?? 'loading'} what="this request" retry={() => { r = null; void load(); }} />
  {:else if q.state === 'yes'}
    <p>{q.mine ? `${q.handle} said yes.` : `You said yes to ${q.handle}.`}</p>
    <a class="lk-btn wide" href="/messages/{q.threadId}">Open the conversation</a>
  {:else if q.state === 'open'}
    <p>You and {q.handle} have a conversation.</p>
    <a class="lk-btn wide" href="/messages/{q.threadId}">Open it</a>
  {:else if q.state !== 'waiting' && q.state !== 'not_now'}
    {#if !said}<p>{q.state === 'withdrawn' ? 'You took this request back.' : 'This request has closed.'}</p>{/if}
  {:else if q.mine}
    <p>Request sent to {q.handle}. If he says yes, your conversation opens.</p>
    {#if q.note}<blockquote>{q.note}</blockquote>{/if}
    <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => answer('withdrawn')}>Withdraw</button>
  {:else}
    {#if q.state === 'not_now'}<p>You said not now. {q.handle} is not told.</p>{/if}
    <p>{q.handle} would like to talk privately.{#if q.met}{' '}{MET[q.met]}{MET[q.met].endsWith('.') ? '' : '.'}{/if}</p>
    {#if q.note}<blockquote>{q.note}</blockquote>{/if}
    <div class="two">
      <button type="button" class="lk-btn" disabled={busy} onclick={() => answer('yes')}>Yes, let's talk</button>
      {#if q.state === 'waiting'}<button type="button" class="lk-btn ghost" disabled={busy} onclick={() => answer('not_now')}>Not now</button>{/if}
    </div>
    <button type="button" class="link" aria-expanded={more} aria-controls="req-more" onclick={openMore}>Block or report</button>
    {#if more}
      <div id="req-more" class="two" role="group" aria-label="Block or report {q.handle}" tabindex="-1">
        <a class="lk-btn ghost" href="/safety/block?handle={encodeURIComponent(q.handle)}">Block</a>
        <button type="button" class="lk-btn ghost" onclick={() => (reporting = true)}>Report</button>
      </div>
    {/if}
  {/if}
  <p class="back"><a href="/messages">Inbox</a></p>
</main>
</LookPage>

{#if q && !q.mine}<ReportSheet bind:open={reporting} kind="member" ref={q.handle} targetHandle={q.handle} />{/if}

<style>
  .req { display: flex; flex-direction: column; gap: var(--rel-md); }
  .req p { margin: 0; overflow-wrap: anywhere; }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  blockquote { margin: 0; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); overflow-wrap: anywhere; }
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
  .link { align-self: flex-start; min-height: 48px; padding: 0; border: 0; background: none; color: var(--t-text); font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
  .back a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
