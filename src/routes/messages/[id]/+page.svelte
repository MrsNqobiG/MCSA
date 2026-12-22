<!-- A20 Conversation. F17 (22 Dec 2026): a page of its own, from GET /api/dm/[id]. His words stay in the box until the server
     has them; sending again after a lost answer lands once (clientRef). No polling: new messages come when he opens the page,
     comes back to it, or taps "Check for new messages". MS-11: the heavy-words offer runs on the phone and tells nobody;
     its wording is the approved screen's and clinician-UNSIGNED. F18: MS-06 what he can do with one message, MS-07 change it (the same box), MS-08 delete it for both;
     Sent, Delivered and Read as a word beside the ticks. -->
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
  import Icon from '$lib/look/Icon.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import MessageSheet from '$lib/components/MessageSheet.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { ago } from '$lib/post-client';
  import { play } from '$lib/look/sound.svelte.js';
  import { cantLoad, deleteMessage, editMessage, loadThread, MET, sendMessage, why, type Message, type Thread } from '$lib/talk-client';

  const id = $derived(page.params.id ?? '');
  const MAX = 2000;
  let t = $state<Thread | null>(null);
  let text = $state('');
  let busy = $state(false);
  let said = $state('');

  let picked = $state<Message | null>(null); // MS-06: the message he tapped
  let canEdit = $state(false);
  let sheet = $state(false), asking = $state(false), reporting = $state(false);
  let changing = $state<{ id: string; until: number; was: string; text: string } | null>(null); // MS-07

  const MARK = { sent: 'Sent', delivered: 'Delivered', read: 'Read' };
  const until = (at: number) => new Date(at).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
  const focus = async (what: string) => { await tick(); document.getElementById(what)?.focus(); };
  const end = () => document.getElementById('dm-end')?.scrollIntoView({ block: 'end' });
  /** the newest page; older ones he already opened stay above it */
  let run = 0;
  async function load(asked = false) {
    const forId = id, nth = ++run, got = await loadThread(fetch, forId);
    if (forId !== id || nth !== run) return; // a slow older answer never puts back what has changed since
    if (got.state !== 'ok') { if (t?.state !== 'ok') t = got; else if (asked) await say(cantLoad(got.state)); return; }
    const had = t?.state === 'ok' ? t.messages : [];
    const fresh = got.messages.filter((m) => !had.some((h) => h.id === m.id));
    const joins = !had.length || got.messages.some((m) => had.some((h) => h.id === m.id)); // more than a page arrived: start from the newest
    // marks, changed words and deleted ones come in place
    t = joins && t?.state === 'ok' ? { ...got, earlier: t.earlier, messages: [...had.map((h) => got.messages.find((m) => m.id === h.id) ?? h), ...fresh] } : got;
    if (asked || (had.length && fresh.some((m) => !m.mine))) await say(fresh.some((m) => !m.mine) ? 'New messages.' : 'Nothing new yet.');
    if (!had.length || fresh.length) { await tick(); end(); }
  }
  $effect(() => { const now = id; t = null; said = ''; busy = false; picked = changing = null; sheet = asking = reporting = false; text = drafts.get(now)?.text ?? ''; void load(); });
  function keep() { const d = drafts.get(id); drafts.set(id, { text, sent: d?.sent ?? '', ref: d?.ref ?? '' }); }
  /** emptied first, so the same words are read out again */
  async function say(words: string) { said = ''; await tick(); said = words; }
  onMount(() => {
    const back = () => { if (document.visibilityState === 'visible' && !busy) void load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  });
  async function check() { if (busy) return; busy = true; const forId = id; await load(true); if (forId === id) busy = false; }
  /** what the server just did to one message, shown at once, also when it is an older one or the next load fails */
  function put(which: string, now: Partial<Message>) { if (t?.state === 'ok') t = { ...t, messages: t.messages.map((m) => (m.id === which ? { ...m, ...now } : m)) }; }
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

  function startEdit() {
    if (!picked) return;
    if (changing && changing.id !== picked.id && changing.text.trim() !== changing.was) { void say("Save or cancel the change you're making first."); void focus('dm-edit'); return; }
    if (changing?.id !== picked.id) changing = { id: picked.id, until: picked.editUntil, was: picked.body, text: picked.body };
    void focus('dm-edit');
  }
  async function stopEdit() { const was = changing?.id; changing = null; await focus('o-' + was); }
  async function saveEdit(e: SubmitEvent) {
    e.preventDefault();
    const words = changing?.text.trim();
    if (!changing || !words || busy) return;
    busy = true; said = '';
    const forId = id, r = await editMessage(fetch, forId, changing.id, words);
    if (forId !== id) return;
    busy = false;
    if (r.ok) {
      const changed = r.body.changed === true;
      put(changing.id, changed ? { body: words, edited: true } : { body: words });
      await stopEdit(); await load(); await say(changed ? 'Changed. It now says Edited.' : 'Your message has these words now.'); return;
    }
    if (r.reason === 'window_closed') { // his words are kept, ready to go as a new message
      text = [text.trim(), words].filter(Boolean).join('\n').slice(0, MAX); keep(); changing = null;
      await say(`${why(r.reason)} Your new words are in the box, to send as a new message.`); await focus('dm-box'); return;
    }
    await say(`${r.reason === 'offline' ? '' : 'Not changed. '}${why(r.reason)} Your new words are still here.`);
  }
  async function remove() {
    if (!picked || busy) return;
    kept = false; busy = true; said = '';
    const forId = id, gone = picked.id, r = await deleteMessage(fetch, forId, gone);
    if (forId !== id) return;
    busy = false;
    if (r.ok) { if (changing?.id === gone) changing = null; put(gone, { deleted: true, body: '', mark: null }); await load(); await focus('m-' + gone); await say('Deleted for both of you.'); }
    else { await focus('o-' + gone); await say(r.reason === 'offline' ? why('offline') : `Not deleted. ${why(r.reason)}`); }
  }
  // "Keep it": back to the message's own button (the sheet the question came from is gone)
  let kept = false;
  $effect(() => { if (!asking) return; kept = true; return () => { if (kept && picked) setTimeout(() => { if (kept) document.getElementById('o-' + picked?.id)?.focus(); }, 50); }; });
  async function copy() {
    const words = picked?.body ?? '', back = 'o-' + picked?.id;
    try { await navigator.clipboard.writeText(words); await say('Copied.'); } catch { await say("This browser won't let the app copy. Press and hold the words to copy them."); }
    await focus(back);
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
      <a class="skip" href="#dm-write">Go to where you write</a>
      <ol aria-label="Messages">
        {#each t.messages as m (m.id)}
          <li class:mine={m.mine} id="m-{m.id}" tabindex="-1"><span class="vh">{m.mine ? 'You' : t.handle}:</span>{#if m.deleted}<span class="words gone">Message deleted</span>{:else}<span class="words">{m.body}</span>{/if}<span class="when"><time datetime={m.createdAt}>{ago(m.createdAt)}</time>{#if m.edited && !m.deleted}{' · Edited'}{/if}{#if m.mark}{' · '}<span class="mark" class:read={m.mark === 'read'}><Icon name="check" size={13} />{#if m.mark !== 'sent'}<Icon name="check" size={13} />{/if}{' '}{MARK[m.mark]}</span>{/if}{#if !m.deleted}<button type="button" class="more" id="o-{m.id}" disabled={busy} onclick={() => { picked = m; canEdit = m.editUntil > Date.now() && t?.state === 'ok' && !t.blocked && !t.readOnly; sheet = true; }}><Icon name="ellipsis" size={20} /><span class="vh">Options for {m.mine ? 'your message' : `${t.handle}'s message`}, {ago(m.createdAt)}</span></button>{/if}</span></li>
        {/each}
      </ol>
    {:else}<p>Nothing here yet. Say hello.</p>{/if}
    <p class="said" role="status" id="dm-write" tabindex="-1">{said}</p>
    {#if t.blocked}<p>You blocked {t.handle}, so neither of you can write here. <a href="/settings/blocked/unblock?handle={encodeURIComponent(t.handle)}">Unblock</a></p>
    {:else if t.readOnly}<p>{why('book_first')} You can still read what you two wrote.</p>
    {:else if changing}
      {#if hasHeavyWordsInText(changing.text)}{@render heavy()}{/if}
      <form onsubmit={saveEdit} data-screen-code="MS-07">
        <label for="dm-edit">Change your message</label>
        <p class="small" id="edit-until">You can change it until {until(changing.until)}. It will say Edited.</p>
        <textarea id="dm-edit" rows="3" maxlength={MAX} readonly={busy} bind:value={changing.text} aria-describedby="edit-until"></textarea>
        <button class="lk-btn wide" disabled={busy || !changing.text.trim()}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={stopEdit}>Cancel</button>
      </form>
    {:else}
      {#if hasHeavyWordsInText(text)}
        {@render heavy()}
      {/if}
      <form onsubmit={submit}>
        <label for="dm-box">Message {t.handle}</label>
        <textarea id="dm-box" rows="3" maxlength={MAX} bind:value={text} oninput={keep}></textarea>
        {#if text.length > MAX - 200}<p class="small">{MAX - text.length} letters left</p>{/if}
        <button class="lk-btn wide" disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    {/if}
    <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={check}>Check for new messages</button>
    <p class="small" id="dm-end">Only the two of you read this conversation in the app.</p>
  {:else}<h1>Conversation</h1><PageState state={t?.state ?? 'loading'} what="this conversation" retry={() => { t = null; void load(); }} />{/if}
</main>
</LookPage>

{#snippet heavy()}
  <aside class="heavy" data-plain="" aria-label="Someone to talk to">
    <p>If tonight is heavy, there's someone to talk to. This stays on your phone. Nobody was notified.</p>
    <a href="/help" data-sveltekit-reload>Talk to someone</a>
  </aside>
{/snippet}

{#if t?.state === 'ok'}
  <MessageSheet bind:open={sheet} message={picked} {canEdit} handle={t.handle} onedit={startEdit} ondelete={() => (asking = true)} oncopy={copy} onreport={() => (reporting = true)} />
  <ConfirmDialog bind:open={asking} title="Delete this message for both of you?" description="The words go at once and can't come back. He may have read them already." confirm="Delete message" cancel="Keep it" onconfirm={remove} />
  <ReportSheet bind:open={reporting} kind="dm" ref={t.handle} targetHandle={t.handle} />
{/if}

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
  .when { display: flex; flex-wrap: wrap; align-items: center; gap: 0 5px; }
  .mark { display: inline-flex; align-items: center; gap: 2px; }
  .mark :global(svg + svg) { margin-left: -8px; }
  .mark.read { font-weight: 700; }
  .gone { font-style: italic; }
  .more { display: inline-flex; align-items: center; justify-content: center; min-width: 48px; min-height: 48px; margin: -8px -12px -10px auto; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; }
  .skip { align-self: flex-start; display: inline-flex; align-items: center; min-height: 48px; }
  .skip:not(:focus) { position: absolute; width: 1px; height: 1px; min-height: 0; overflow: hidden; clip: rect(0 0 0 0); }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  form { display: flex; flex-direction: column; gap: 8px; }
  label { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .heavy { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-surface); }
  .heavy a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
