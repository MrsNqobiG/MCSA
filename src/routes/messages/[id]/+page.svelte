<!-- A20 Conversation. F17 (22 Dec 2026): a page of its own, from GET /api/dm/[id]. His words stay in the box until the server
     has them; sending again after a lost answer lands once (clientRef). No polling: new messages come when he opens the page,
     comes back to it, or taps "Check for new messages". MS-11: the heavy-words offer runs on the phone and tells nobody;
     its wording is the approved screen's and clinician-UNSIGNED. -->
<script module lang="ts">
  // what he was writing in each conversation, and the one-time reference it was last sent with: kept while the app is open,
  // never written to the phone (the storage policy has no row for it; the queue for no signal is F18)
  const drafts = new Map<string, { text: string; sent: string; ref: string }>();
</script>

<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { ago } from '$lib/post-client';
  import { play } from '$lib/look/sound.svelte.js';
  import { cantLoad, loadThread, MET, sendMessage, why, type Thread } from '$lib/talk-client';

  const id = $derived(page.params.id ?? '');
  const MAX = 2000;
  let t = $state<Thread | null>(null);
  let text = $state('');
  let busy = $state(false);
  let said = $state('');

  const end = () => document.getElementById('dm-end')?.scrollIntoView({ block: 'end' });
  /** the newest page; older ones he already opened stay above it */
  async function load(asked = false) {
    const forId = id, got = await loadThread(fetch, forId);
    if (forId !== id) return;
    if (got.state !== 'ok') { if (t?.state !== 'ok') t = got; else if (asked) await say(cantLoad(got.state)); return; }
    const had = t?.state === 'ok' ? t.messages : [];
    const fresh = got.messages.filter((m) => !had.some((h) => h.id === m.id));
    const joins = !had.length || got.messages.some((m) => had.some((h) => h.id === m.id)); // more than a page arrived: start from the newest
    t = joins && t?.state === 'ok' ? { ...got, earlier: t.earlier, messages: [...had, ...fresh] } : got;
    if (asked || (had.length && fresh.some((m) => !m.mine))) await say(fresh.some((m) => !m.mine) ? 'New messages.' : 'Nothing new yet.');
    if (!had.length || fresh.length) { await tick(); end(); }
  }
  $effect(() => { const now = id; t = null; said = ''; busy = false; text = drafts.get(now)?.text ?? ''; void load(); });
  function keep() { const d = drafts.get(id); drafts.set(id, { text, sent: d?.sent ?? '', ref: d?.ref ?? '' }); }
  /** emptied first, so the same words are read out again */
  async function say(words: string) { said = ''; await tick(); said = words; }
  onMount(() => {
    const back = () => { if (document.visibilityState === 'visible' && !busy) void load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  });
  async function earlier() {
    if (t?.state !== 'ok' || busy) return;
    busy = true;
    const forId = id, top = t.messages[0]?.id, got = await loadThread(fetch, forId, top);
    if (forId !== id) return;
    if (got.state === 'ok' && t?.state === 'ok') { t = { ...t, earlier: got.earlier, messages: [...got.messages, ...t.messages] }; await tick(); document.getElementById('m-' + got.messages.at(-1)?.id)?.focus(); }
    else await say(cantLoad(got.state));
    busy = false;
  }
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    busy = true; said = '';
    const forId = id, was = drafts.get(forId);
    const ref = was?.ref && was.sent === body ? was.ref : crypto.randomUUID(); // the same words again after a lost answer: the same message
    drafts.set(forId, { text, sent: body, ref });
    const r = await sendMessage(fetch, forId, body, ref);
    if (r.ok) { const now = drafts.get(forId)?.text ?? ''; drafts.set(forId, { text: now.trim() === body ? '' : now, sent: '', ref: '' }); }
    if (forId !== id) return;
    if (r?.ok) play('send'); // only once the server has it
    if (r.ok) { text = drafts.get(forId)?.text ?? ''; await load(); await say('Sent.'); }
    else if (r.reason === 'book_first') { await load(); await say(`Not sent. ${why(r.reason)}`); }
    else await say(r.reason === 'offline' ? why('offline') : `Not sent. ${why(r.reason)}`);
    busy = false;
    await tick(); document.getElementById('dm-box')?.focus();
  }
</script>

<svelte:head><title>{t?.state === 'ok' && t.handle ? t.handle : 'Conversation'} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="talk" data-screen-code="A20" data-state={t?.state ?? 'loading'}>
  <p class="back"><a href="/messages">Inbox</a></p>
  {#if t?.state === 'ok'}
    <header>
      <h1>{t.handle}</h1>
        {#if t.met}<p class="small">{MET[t.met]}</p>{/if}
        <p class="acts"><a class="lk-btn ghost sm" href="/messages/{t.threadId}/info">Report, block and more<span class="vh"> about {t.handle}</span></a></p>
    </header>
    {#if t.earlier}<button type="button" class="lk-btn ghost wide" disabled={busy} onclick={earlier}>Show earlier messages</button>{/if}
    {#if t.messages.length}
      <ol aria-label="Messages">
        {#each t.messages as m (m.id)}
          <li class:mine={m.mine} id="m-{m.id}" tabindex="-1"><span class="vh">{m.mine ? 'You' : t.handle}:</span><span class="words">{m.body}</span><span class="when"><time datetime={m.createdAt}>{ago(m.createdAt)}</time>{#if m.mine}{' · Sent'}{/if}</span></li>
        {/each}
      </ol>
    {:else}<p>Nothing here yet. Say hello.</p>{/if}
    <p class="said" role="status">{said}</p>
    {#if t.blocked}<p>You blocked {t.handle}, so neither of you can write here. <a href="/settings/blocked/unblock?handle={encodeURIComponent(t.handle)}">Unblock</a></p>
    {:else if t.readOnly}<p>{why('book_first')} You can still read what you two wrote.</p>
    {:else}
      {#if hasHeavyWordsInText(text)}
        <aside class="heavy" data-plain="" aria-label="Someone to talk to">
          <p>If tonight is heavy, there's someone to talk to. This stays on your phone. Nobody was notified.</p>
          <a href="/help" data-sveltekit-reload>Talk to someone</a>
        </aside>
      {/if}
      <form onsubmit={submit}>
        <label for="dm-box">Message {t.handle}</label>
        <textarea id="dm-box" rows="3" maxlength={MAX} bind:value={text} oninput={keep}></textarea>
        {#if text.length > MAX - 200}<p class="small">{MAX - text.length} letters left</p>{/if}
        <button class="lk-btn wide" disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    {/if}
    <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => load(true)}>Check for new messages</button>
    <p class="small" id="dm-end">Only the two of you read this conversation in the app.</p>
  {:else}<h1>Conversation</h1><PageState state={t?.state ?? 'loading'} what="this conversation" retry={() => { t = null; void load(); }} />{/if}
</main>
</LookPage>

<style>
  .talk { display: flex; flex-direction: column; gap: var(--rel-md); }
  header { display: flex; flex-direction: column; gap: 4px; }
  header h1 { margin-top: 0; overflow-wrap: anywhere; }
  .back, header p, .said, .small, .heavy p { margin: 0; }
  .back a { display: inline-flex; align-items: center; min-height: 48px; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { align-self: flex-start; max-width: 84%; display: flex; flex-direction: column; gap: 4px; padding: 11px 15px; border-radius: 14px 14px 14px 3px; background: var(--t-surface); box-shadow: var(--lk-lift); font-size: calc(16px * var(--lk-a)); line-height: 1.45; }
  li.mine { align-self: flex-end; border-radius: 14px 14px 3px 14px; background: var(--t-wash); }
  .words { overflow-wrap: anywhere; white-space: pre-wrap; }
  .when { color: var(--t-muted); font-size: calc(12.5px * var(--lk-a)); }
  .mine .when { color: var(--t-text); }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  form { display: flex; flex-direction: column; gap: 8px; }
  label { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .heavy { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-surface); }
  .heavy a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
