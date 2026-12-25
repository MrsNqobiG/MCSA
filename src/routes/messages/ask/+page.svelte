<!-- MS-01 "Can we talk?" (?handle=). F17 (22 Dec 2026). The server says what he may do with this man; nothing opens until
     the other man says yes. Crew mates, a grootman pair and an open conversation go straight in. MS-02 is the request's own page. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { askToTalk, loadStand, MET, openThread, why, type Stand } from '$lib/talk-client';

  const handle = $derived(page.url.searchParams.get('handle') ?? '');
  const MAX = 140;
  let s = $state<Stand | null>(null);
  let note = $state('');
  let busy = $state(false);
  let said = $state('');
  const name = $derived(s?.state === 'ok' ? s.stand.handle ?? handle : handle);
  const NEXT: Record<string, [string, string]> = {
    locked: ['/?screen=rooms', 'Find a Fireside'], not_met: ['/?screen=rooms', 'Find a Fireside'], book_first: ['/better-man/pros', 'See the pros'],
    blocked: ['/settings/blocked', 'Men you blocked']
  };

  async function load() {
    const forHandle = handle;
    s = null; said = '';
    const got = await loadStand(fetch, forHandle);
    if (forHandle !== handle) return;
    s = got;
  }
  $effect(() => { void handle; note = ''; void load(); });
  async function say(words: string) { said = ''; await tick(); said = words; busy = false; await tick(); document.getElementById('ask-said')?.focus(); }
  async function open() {
    if (busy) return;
    busy = true;
    const r = await openThread(fetch, name);
    if (r.ok) await goto(`/messages/${r.body.threadId}`); else await say(why(r.reason));
  }
  async function ask(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    const r = await askToTalk(fetch, name, note); // asking twice is safe: the waiting request answers
    if (r.ok) { if (r.body.state !== 'open') carryHelp(note); await goto(r.body.state === 'open' ? `/messages/${r.body.threadId}` : `/messages/requests/${r.body.requestId}`); return; }
    if (r.reason !== 'offline') { const words = why(r.reason); await load(); if (s?.state === 'ok' && s.stand.state === 'no') { busy = false; await tick(); document.getElementById('ask-why')?.focus(); } else await say(words); } else await say(why(r.reason));
  }
</script>

<svelte:head><title>Can we talk? · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="ask" data-screen-code="MS-01" data-state={s?.state === 'ok' ? s.stand.state : s?.state ?? 'loading'}>
  <h1>Can we talk?</h1>
  <p id="ask-said" class="said" role="status" tabindex="-1">{said}</p>
  {#if s?.state !== 'ok'}<PageState state={s?.state ?? 'loading'} what="this" gone="We can't find him." retry={load} />
  {:else if s.stand.state === 'may_ask'}
    <p>Ask {name} if you can talk privately. Nothing opens until he says yes.</p>
    <form onsubmit={ask}>
      <label for="ask-note">A short line (optional)</label>
      <textarea id="ask-note" rows="2" maxlength={MAX} bind:value={note} aria-describedby="ask-sees"></textarea>
      <p id="ask-sees" class="small">He'll see your name, this line and "{MET[s.stand.met]}".</p>
      {#if hasHeavyWordsInText(note)}
        <aside class="heavy" data-plain="" aria-label="Someone to talk to"><p>If tonight is heavy, there's someone to talk to. This stays on your phone. Nobody was notified.</p><a href="/help" data-sveltekit-reload>Talk to someone</a></aside>
      {/if}
      <button class="lk-btn wide" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
      <a class="lk-btn ghost wide" href="/messages">Cancel</a>
    </form>
  {:else if s.stand.state === 'open'}
    <p>{s.stand.threadId ? `You and ${name} already have a conversation.` : `You can write to ${name} without asking first.`}</p>
    {#if s.stand.threadId}<a class="lk-btn wide" href="/messages/{s.stand.threadId}">Open the conversation</a>
    {:else}<button type="button" class="lk-btn wide" disabled={busy} onclick={open}>Open a conversation</button>{/if}
  {:else if s.stand.state === 'asked' || s.stand.state === 'asked_you'}
    <p>{s.stand.state === 'asked' ? `You already asked ${name}. If he says yes, your conversation opens.` : `${name} asked you first.`}</p>
    <a class="lk-btn wide" href="/messages/requests/{s.stand.requestId}">{s.stand.state === 'asked' ? 'See your request' : 'Answer him'}</a>
  {:else}
    <p id="ask-why" tabindex="-1">{why(s.stand.reason)}</p>
    {#if NEXT[s.stand.reason]}<a class="lk-btn wide" href={NEXT[s.stand.reason][0]}>{NEXT[s.stand.reason][1]}</a>{/if}
  {/if}
  <p class="back"><a href="/messages">Inbox</a></p>
</main>
</LookPage>

<style>
  .ask, form { display: flex; flex-direction: column; gap: var(--rel-md); }
  .ask p { margin: 0; overflow-wrap: anywhere; }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  label { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .heavy { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-surface); }
  .heavy a, .back a { display: inline-flex; align-items: center; min-height: 48px; }
  .heavy a { font-weight: 700; color: var(--t-text); }
</style>
