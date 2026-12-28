<!-- A20 Conversation. F17 (22 Dec 2026): a page of its own, from GET /api/dm/[id]. His words stay in the box until the server
     has them; sending again after a lost answer lands once (clientRef). No polling: new messages come when he opens the page,
     comes back to it, or taps "Check for new messages". MS-11: the heavy-words offer runs on the phone and tells nobody;
     its wording is the approved screen's and clinician-UNSIGNED. F18: MS-06 what he can do with one message, MS-07 change it (the same box), MS-08 delete it for both;
     Sent, Delivered and Read as a word beside the ticks. -->
<script module lang="ts">
  // what he was writing in each conversation, and the one-time reference it was last sent with: kept while the app is open,
  // never written to the phone. What he SENDS with no signal is (F20, message-store.ts)
  const drafts = new Map<string, { text: string; sent: string; ref: string }>();
  /** a sticker whose answer got lost: tapped again, it lands once */
  const stickerRefs = new Map<string, string>();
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
  import SessionInTalk from '$lib/components/SessionInTalk.svelte';
  import StickerWords from '$lib/components/StickerWords.svelte';
  import { STICKER_WORDS } from '$lib/sticker-words.js';
  import PageState from '$lib/look/PageState.svelte';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { ago } from '$lib/post-client';
  import { play } from '$lib/look/sound.svelte.js';
  import { cantLoad, editMessage, loadThread, MET, why, type Message, type Thread } from '$lib/talk-client';
  import { act, mark, mayRead, onlyFor, onPhone, sendWaiting, takeBack, tell, waitingFor, type Kept } from '$lib/message-store';

  const id = $derived(page.params.id ?? '');
  const MAX = 2000;
  let t = $state<Thread | null>(null);
  let text = $state(''), heavySent = $state(''); // G46: help stays offered after heavy words went
  let busy = $state(false);
  let said = $state('');

  type Line = Extract<Kept, { kind: 'send' }>;
  let away = $state(false); // no answer from MCSA: his name comes from this phone, and what he writes waits here
  let held = $state(false); // … or his "receipts off" is not saved yet, and reading would show the other man "Read"
  let kept = $state<Kept[]>([]);
  let went = $state<Line[]>([]); // sent, but not in a loaded page yet: he never sees his words vanish
  const lines = $derived(kept.flatMap((w) => (w.kind === 'send' ? [w] : [])));
  const going = $derived(new Map(kept.flatMap((w) => (w.kind === 'delete' ? [[w.message, w] as const] : []))));
  /** what waits in this conversation. A phone that can't open its store has nothing waiting. true: something of his can go, here or elsewhere */
  async function show(who: string): Promise<boolean> {
    const forId = id, all = await waitingFor(who).catch(() => []);
    if (forId === id) kept = all.filter((w) => w.kind !== 'receipts' && w.thread === forId);
    return all.some((w) => !w.no);
  }
  /** send what waits, in every conversation. It loads again only when something changed, so it ends. */
  async function flush(who: string, asked = false) {
    const forId = id, w = await sendWaiting(fetch, who).catch(() => null);
    if (forId !== id) return;
    if (w && (w.sent.length || w.deleted || w.refused)) {
      went = [...went, ...w.sent.filter((x) => x.thread === forId)];
      if (w.sent.length) play('send');
      await show(who); await load(); await say(tell(w));
    } else { await show(who); if (asked) await say(w && w.why !== 'offline' ? why(w.why) : 'Still no answer from MCSA. Nothing was lost.'); }
    if (away && (w?.why === 'signed_out' || w?.why === 'other_man')) await load(); // a real answer: the phone's copy is not shown over it
  }
  async function sendNow() { if (busy || t?.state !== 'ok') return; busy = true; said = ''; const forId = id; await flush(t.me, true); if (forId === id) { busy = false; if (!document.activeElement || document.activeElement === document.body) await focus('dm-write'); } }
  /** no answer: the conversation as far as this phone knows it, so he can still write */
  async function fromPhone(forId: string, nth: number) {
    const p = await onPhone().catch(() => null);
    const row = p?.threads.find((x) => x.id === forId), handle = row?.handle ?? p?.waiting.flatMap((w) => (w.kind !== 'receipts' && w.thread === forId ? [w.handle] : []))[0];
    if (!p || !handle || forId !== id || nth !== run) return;
    away = true;
    t = { state: 'ok', me: p.who, threadId: forId, handle, met: null, blocked: false, readOnly: false, earlier: false, messages: [] };
    kept = p.waiting.filter((w) => w.kind !== 'receipts' && w.thread === forId);
  }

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
  const HELD = "Your change to read receipts isn't saved yet. New messages stay closed until it is, so he doesn't see Read.";
  /** true: it really loaded */
  async function load(asked = false): Promise<boolean> {
    const forId = id, nth = ++run, at = mark(), may = await mayRead(fetch);
    const got: Thread = may === 'yes' ? await loadThread(fetch, forId) : { state: may === 'held' ? 'error' : 'signed_out' };
    if (forId !== id || nth !== run) return false; // a slow older answer never puts back what has changed since
    held = may === 'held';
    if (got.state === 'error') {
      if (t?.state !== 'ok') { t = got; await fromPhone(forId, nth); }
      else if (asked) await say(held ? HELD : cantLoad('error'));
      return false;
    }
    if (got.state !== 'ok') { // a real answer: the phone's copy is not shown over it
      if (got.state === 'signed_out') await onlyFor(null).catch(() => {});
      if (t?.state !== 'ok' || away) { t = got; away = false; kept = []; } else if (asked) await say(cantLoad(got.state));
      return false;
    }
    if (away) { t = null; away = false; }
    went = [];
    void onlyFor(got.me, at).catch(() => {}).then(() => show(got.me)).then((some) => { if (some && forId === id) void flush(got.me); });
    const had = t?.state === 'ok' ? t.messages : [];
    const fresh = got.messages.filter((m) => !had.some((h) => h.id === m.id));
    const joins = !had.length || got.messages.some((m) => had.some((h) => h.id === m.id)); // more than a page arrived: start from the newest
    // marks, changed words and deleted ones come in place
    t = joins && t?.state === 'ok' ? { ...got, earlier: t.earlier, messages: [...had.map((h) => got.messages.find((m) => m.id === h.id) ?? h), ...fresh] } : got;
    if (asked || (had.length && fresh.some((m) => !m.mine))) await say(fresh.some((m) => !m.mine) ? 'New messages.' : 'Nothing new yet.');
    if (!had.length || fresh.length) { await tick(); end(); }
    return true;
  }
  $effect(() => { const now = id; t = null; said = ''; busy = false; picked = changing = null; sheet = asking = reporting = away = held = false; kept = []; went = []; text = drafts.get(now)?.text ?? ''; void load(); });
  function keep() { const d = drafts.get(id); drafts.set(id, { text, sent: d?.sent ?? '', ref: d?.ref ?? '' }); }
  /** emptied first, so the same words are read out again */
  async function say(words: string) { said = ''; await tick(); said = words; }
  onMount(() => {
    const back = () => { if (document.visibilityState === 'visible' && !busy) void load(); };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); };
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
    if (!body || busy || t?.state !== 'ok') return;
    busy = true; said = '';
    const { me, handle } = t;
    const forId = id, was = drafts.get(forId);
    const ref = was?.ref && was.sent === body ? was.ref : crypto.randomUUID(); // the same words again after a lost answer: the same message
    drafts.set(forId, { text, sent: body, ref });
    const r = await act(fetch, { kind: 'send', who: me, thread: forId, handle, at: Date.now(), ref, body });
    const off = r.state === 'done' || r.state === 'waits'; // out of the box: sent, or in its turn on this phone
    if (off) { const now = drafts.get(forId)?.text ?? ''; drafts.set(forId, { text: now.trim() === body ? '' : now, sent: '', ref: '' }); }
    if (forId !== id) return;
    if (off) { text = drafts.get(forId)?.text ?? ''; if (hasHeavyWordsInText(body)) heavySent = id; }
    if (r.state === 'done') { // only once the server has it
      play('send'); went = [...went, ...(r.went?.sent.filter((x) => x.thread === forId) ?? [{ kind: 'send' as const, who: me, thread: forId, handle, at: Date.now(), ref, body, id: -1 }])]; // and the older ones that went with it
      await show(me); await load(); await say('Sent.');
    } else if (r.state === 'waits') { await show(me); await say('Not sent yet. It is kept on this phone.'); }
    else if (r.state === 'unkept') await say(`${why(r.reason === 'gone' ? 'gone' : 'offline')} Your words are still in the box. Sending them again is safe: they arrive once.`);
    else {
      if (r.reason === 'book_first') await load();
      await say(`Not sent. ${why(r.reason)} Your words are still in the box.`);
    }
    busy = false;
    await tick(); document.getElementById('dm-box')?.focus();
  }

  // A6 (L1133): text-only stickers until the art exists. One goes the way a message does, and leaves what he is writing alone
  let stickers = $state(false);
  const withPro = $derived(t?.state === 'ok' && (t.met === 'expert' || t.met === 'reached_out')); // pros never send or get one
  async function sticker(body: string) {
    if (busy || t?.state !== 'ok') return;
    busy = true; said = '';
    const { me, handle } = t, forId = id, key = `${me}|${forId}|${body}`, ref = stickerRefs.get(key) ?? crypto.randomUUID();
    stickerRefs.set(key, ref);
    const r = await act(fetch, { kind: 'send', who: me, thread: forId, handle, at: Date.now(), ref, body });
    if (r.state !== 'unkept') stickerRefs.delete(key);
    if (forId !== id) return;
    if (r.state === 'done') {
      play('send'); went = [...went, ...(r.went?.sent.filter((x) => x.thread === forId) ?? [{ kind: 'send' as const, who: me, thread: forId, handle, at: Date.now(), ref, body, id: -1 }])];
      await show(me); await load(); await say('Sticker sent.');
    } else if (r.state === 'waits') { await show(me); await say('Not sent yet. It is kept on this phone.'); }
    else if (r.state === 'unkept') await say(`${why(r.reason === 'gone' ? 'gone' : 'offline')} Sending the same sticker again is safe: it arrives once.`);
    else { if (r.reason === 'book_first') await load(); await say(`Not sent. ${why(r.reason)}`); }
    busy = false;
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
      text = [text.trim(), words].filter(Boolean).join('\n'); keep(); changing = null; // too long is said when he sends it, never cut
      await say(`${why(r.reason)} Your new words are in the box, to send as a new message.`); await focus('dm-box'); return;
    }
    await say(`${r.reason === 'offline' ? '' : 'Not changed. '}${why(r.reason)} Your new words are still here.`);
  }
  async function remove() {
    if (!picked || busy || t?.state !== 'ok') return;
    keptIt = false; busy = true;
    const { me, handle } = t; said = '';
    const forId = id, gone = picked.id, r = await act(fetch, { kind: 'delete', who: me, thread: forId, handle, at: Date.now(), message: gone });
    if (forId !== id) return;
    busy = false;
    if (r.state === 'done') { if (changing?.id === gone) changing = null; put(gone, { deleted: true, body: '', mark: null }); await show(me); await load(); await focus('m-' + gone); await say('Deleted for both of you.'); }
    else {
      await show(me); await focus('m-' + gone);
      await say(r.state === 'waits' ? 'Not deleted yet. It goes the next time you open your messages with signal.' : r.state === 'unkept' ? why(r.reason === 'gone' ? 'gone' : 'offline') : `Not deleted. ${why(r.reason)}`);
    }
  }
  // "Keep it": back to the message's own button (the sheet the question came from is gone)
  let keptIt = false;
  $effect(() => { if (!asking) return; keptIt = true; return () => { if (keptIt && picked) setTimeout(() => { if (keptIt) document.getElementById('o-' + picked?.id)?.focus(); }, 50); }; });
  /** out of the line, words back in the box, with the reference they may already have landed under: sent again, they land once */
  async function back(w: Line) {
    if (busy || t?.state !== 'ok') return;
    busy = true; said = '';
    const forId = id, me = t.me, had = await takeBack(w.id).catch(() => null);
    if (had) { // before anything else: he may have opened another conversation by now
      const now = (drafts.get(forId)?.text ?? '').trim(), words = [w.body, now].filter(Boolean).join('\n'); // too long is said when he sends it, never cut
      drafts.set(forId, now ? { text: words, sent: '', ref: '' } : { text: words, sent: w.body, ref: w.ref });
      if (forId === id) text = words;
    }
    if (forId !== id) return;
    await show(me); busy = false;
    if (had === false) await load();
    await tick(); await focus(document.getElementById('dm-box') ? 'dm-box' : 'dm-write');
    await say(had ? (w.no ? 'Taken back.' : 'Taken back. It may have got through before the signal dropped. If it did, you will see it here once there is signal.') : had === false ? 'Too late: it has been sent. You can still delete it.' : "This phone couldn't take it back. Try again in a moment.");
  }
  /** a delete that has not gone yet: he keeps the message after all */
  async function keepAfterAll(m: string) {
    const w = going.get(m);
    if (!w || busy || t?.state !== 'ok') return;
    busy = true; said = '';
    const forId = id, had = await takeBack(w.id).catch(() => null);
    if (forId !== id) return;
    await show(t.me);
    const sure = had !== null && await load();
    if (forId !== id) return;
    busy = false;
    const there = t?.state === 'ok' && t.messages.some((x) => x.id === m && !x.deleted);
    await focus('m-' + m); await say(had && !sure ? "Kept, unless the delete got through before the signal dropped. You'll see when there is signal." : had && there ? 'Kept.' : had !== null ? 'Too late: it has been deleted.' : "This phone couldn't do that. Try again in a moment.");
  }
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
    {@const him = t.handle}
    <header>
      <h1>{t.handle}</h1>
        {#if t.met}<p class="small">{MET[t.met]}</p>{/if}
        <p class="acts"><a class="lk-btn ghost sm" href="/messages/{t.threadId}/info">Report, block and more<span class="vh"> about {t.handle}</span></a></p>
    </header>
    {#if t.met === 'expert' && !away}{#key t.threadId}<SessionInTalk handle={t.handle} />{/key}{/if}
    {#if t.earlier}<button type="button" class="lk-btn ghost wide" disabled={busy} onclick={earlier}>Show earlier messages</button>{/if}
    {#if away}<p>{held ? HELD : "MCSA didn't answer, so what you two wrote isn't on the screen."} You can still write to {him}. It waits on this phone.{#if going.size}{' '}{going.size === 1 ? '1 delete is' : `${going.size} deletes are`} waiting too.{/if}</p>{/if}
    {#if t.messages.length || lines.length || went.length}
      <a class="skip" href="#dm-write">Go to where you write</a>
      <ol aria-label="Messages">
        {#each t.messages as m (m.id)}
          <li class:mine={m.mine} id="m-{m.id}" tabindex="-1"><span class="vh">{m.mine ? 'You' : t.handle}:</span>{#if m.deleted}<span class="words gone">Message deleted</span>{:else}<span class="words" class:sticker={!withPro && STICKER_WORDS.includes(m.body)}>{m.body}</span>{/if}<span class="when"><time datetime={m.createdAt}>{ago(m.createdAt)}</time>{#if m.edited && !m.deleted}{' · Edited'}{/if}{#if m.mark}{' · '}<span class="mark" class:read={m.mark === 'read'}><Icon name="check" size={13} />{#if m.mark !== 'sent'}<Icon name="check" size={13} />{/if}{' '}{MARK[m.mark]}</span>{/if}{#if going.has(m.id) && !m.deleted}{' · '}<span class="mark"><Icon name="clock" size={13} />{' '}{going.get(m.id)?.no ? `Not deleted. ${why(going.get(m.id)?.no ?? '')}` : 'Not deleted yet'}</span><button type="button" class="take" disabled={busy} onclick={() => keepAfterAll(m.id)}>Keep it<span class="vh">: {m.body.slice(0, 40)}</span></button>{/if}{#if !m.deleted}<button type="button" class="more" id="o-{m.id}" disabled={busy} onclick={() => { picked = m; canEdit = m.editUntil > Date.now() && t?.state === 'ok' && !t.blocked && !t.readOnly; sheet = true; }}><Icon name="ellipsis" size={20} /><span class="vh">Options for {m.mine ? 'your message' : `${t.handle}'s message`}, {ago(m.createdAt)}</span></button>{/if}</span></li>
        {/each}
        {#each went.filter((w) => !lines.some((x) => x.ref === w.ref)) as w (w.ref)}<li class="mine"><span class="vh">You:</span><span class="words" class:sticker={!withPro && STICKER_WORDS.includes(w.body)}>{w.body}</span><span class="when"><span class="mark"><Icon name="check" size={13} />{' '}Sent</span></span></li>{/each}
        {#each lines as w (w.ref)}
          <li class="mine"><span class="vh">You:</span><span class="words" class:sticker={!withPro && STICKER_WORDS.includes(w.body)}>{w.body}</span><span class="when"><span class="mark"><Icon name="clock" size={13} />{' '}{w.no ? `Not sent. ${why(w.no)}` : 'Not sent yet'}</span><button type="button" class="take" disabled={busy} onclick={() => back(w)}>Take back<span class="vh"> {w.body.slice(0, 40)}</span></button></span></li>
        {/each}
      </ol>
      {#if kept.some((w) => !w.no)}<p class="small">It goes the next time you open your messages with signal. If you log out first, it is gone.</p>
        <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={sendNow}>Try to send it now</button>{/if}
    {:else if !away}<p>Nothing here yet. Say hello.</p>{/if}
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
      {#if hasHeavyWordsInText(text) || heavySent === id}
        {@render heavy()}
      {/if}
      <form onsubmit={submit}>
        <label for="dm-box">Message {t.handle}</label>
        <textarea id="dm-box" rows="3" maxlength={MAX} bind:value={text} oninput={keep}></textarea>
        {#if text.length > MAX - 200}<p class="small">{text.length > MAX ? `${text.length - MAX} letters too long` : `${MAX - text.length} letters left`}</p>{/if}
        <button class="lk-btn wide" disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</button>
        {#if !withPro}<button type="button" class="lk-btn ghost wide" aria-disabled={busy} onclick={() => { if (!busy) stickers = true; }}>Use a sticker</button>{/if}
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
  <StickerWords bind:open={stickers} handle={t.handle} onpick={sticker} />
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
  .sticker { font: 500 calc(27px * var(--lk-a)) / 1.1 var(--lk-display); }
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
  .take { min-height: 48px; margin: -8px -6px -8px auto; padding: 0 6px; border: 0; background: none; color: inherit; font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  form { display: flex; flex-direction: column; gap: 8px; }
  label { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .heavy { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-surface); }
  .heavy a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
