<script lang="ts">
  // L430 — Better Man → Journal (N119; Better Me Journal spec §4). Private, encrypted on this phone, works offline,
  // nothing sent. Help comes first. The heavy-words card is his alone: nothing is sent, flagged or read by anyone.
  // States, as the 7 Nov rules ask: loading (words), empty (what is missing, why, a way out), saving, saved, a specific
  // error. Focus never falls to the page body when a button removes itself (review, L430).
  import { onDestroy, onMount, tick } from 'svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { PROMPTS, PRIVACY_NOTE, CHECK_NOTE, BACKUP_LINE, journalCheck, exportText, newestFirst, when, spokenParts } from '$lib/journal.js';
  import { load as loadAccess, speakLines, stopSpeaking, voicesKnown } from '$lib/access-prefs.js';
  import { takeShared } from '$lib/share-in.js';
  import { addEntry, listEntries, deleteEntry, wipeJournal, loadDraft, keepDraft } from '$lib/journal-store.js';

  type Entry = { id: number; at: number; prompt: string | null; text: string };
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let entries = $state<Entry[]>([]);
  let unreadable = $state(0);
  let prompt = $state<string | null>(null);
  let text = $state('');
  let saving = $state(false);
  let empty = $state(false); // he pressed Save with nothing written
  let status = $state(''); // the one live line
  let card = $state<ReturnType<typeof journalCheck>['card']>(null);
  let confirming = $state<number | 'all' | 'file' | null>(null);
  let box: HTMLTextAreaElement | undefined = $state();

  /** set the live line so a repeat of the same words is announced again */
  async function say(words: string) {
    status = '';
    await tick();
    status = words;
  }
  /** focus by id after the DOM settles (a button that removes itself must not drop focus to the body) */
  async function focusId(id: string) {
    await tick();
    document.getElementById(id)?.focus();
  }

  async function load() {
    try {
      const r = await listEntries();
      entries = newestFirst(r.entries);
      unreadable = r.unreadable;
      view = 'ready';
    } catch {
      view = 'unavailable';
    }
  }
  // Save works only once this code runs. Before that a tap is the browser's own form send: it reloads the page and his
  // words are lost with no message (a slow phone, 18 Dec). So Save is disabled until mounted.
  let mounted = $state(false);
  // F13 (BM-11 "draft kept"): words he hasn't saved are kept on this phone, encrypted like the entries, until he saves or clears them
  let timer: ReturnType<typeof setTimeout> | undefined;
  let kept = { prompt: null as string | null, text: '' };
  // F84: whether the words in the box are on the phone yet ('kept') or still on their way ('waiting'). Not shown; tests read it.
  let draft = $state<'kept' | 'waiting'>('kept');
  /** the writes still on their way to the phone: his unsaved words, and an entry he just saved (F150: "Leave now" waits for both) */
  let running: Promise<void> = Promise.resolve(), storing: Promise<void> = Promise.resolve();
  async function keepNow(): Promise<void> {
    clearTimeout(timer);
    const his = onlyStart() ? '' : text; // erased back to the start: what he took out goes too
    if (saving || (his === kept.text && (!his || prompt === kept.prompt))) return running.then(() => { if (his === kept.text) draft = 'kept'; });
    const mine = (kept = { prompt, text: his });
    running = keepDraft(kept).then(() => {}, () => {}); // storage refused: the box still has his words, and Save says so
    await running;
    if (kept === mine) draft = 'kept';
  }
  $effect(() => { void text; void prompt; if (!mounted) return; draft = 'waiting'; clearTimeout(timer); timer = setTimeout(keepNow, 300); });
  // F40: from "Want to talk about it?" the box has a start. On its own it is not his words: never kept, never saved, and not there again on Back or a reload.
  const START = 'What is on my mind today: ', onlyStart = () => text.trim() === START.trim();
  // BM-42: words from another app go in the box after anything unsaved, and nothing is an entry until he taps Save
  let shared = $state<{ before: string; whole: string } | null>(null);
  async function putShared(words: string | null) {
    if (!words) { await say("What you shared didn't arrive. Go back to the other app and share it again."); return; }
    const before = text;
    text = before.trim() ? `${before.trimEnd()}\n\n${words}` : words;
    shared = { before, whole: text };
    await say(before.trim() ? 'What you shared is below your unsaved words. Save it, or leave it out.' : 'What you shared is in the box. Save it, or leave it out.');
    box?.focus();
  }
  async function leaveOut() {
    if (!shared) return;
    text = shared.before; shared = null;
    await say('Left out. Nothing was saved.');
    box?.focus();
  }
  onMount(() => {
    const query = new URLSearchParams(location.search), started = query.has('start'), sharedIn = query.has('shared');
    if (started || sharedIn) history.replaceState(history.state, '', location.pathname);
    void (async () => {
      await load();
      const d = view === 'ready' ? await loadDraft().catch(() => null) : null;
      if (d) { kept = d; prompt ??= d.prompt; text = text.startsWith(d.text) ? text : text ? `${d.text}\n${text}` : d.text; // what he typed while it opened goes after it; F145: Firefox puts the box back by itself on a reload, so the same words are never doubled
        await say('Your unsaved words are still here.'); }
      else if (view === 'ready' && !text && started) text = START;
      if (sharedIn) await putShared(await takeShared().catch(() => null));
      mounted = true;
    })();
    const away = () => { if (document.visibilityState === 'hidden') void keepNow(); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); void keepNow(); };
  });

  function pick(p: string) {
    prompt = prompt === p ? null : p;
    box?.focus();
  }

  function save(e: SubmitEvent) {
    e.preventDefault();
    if (!saving) storing = keepEntry();
  }
  async function keepEntry() {
    if (!text.trim() || onlyStart()) { empty = true; await say('Write something first. Even one line is fine.'); box?.focus(); return; }
    empty = false;
    saving = true;
    const words = text;
    try {
      await addEntry({ prompt, text: words });
      card = journalCheck(words).card; // on this phone only; never stored with the entry
      text = '';
      prompt = null;
      kept = { prompt: null, text: '' };
      await keepDraft(null).catch(() => {});
      await load();
      await say(card ? 'Saved on this phone. A help card is below.' : 'Saved on this phone.');
    } catch {
      await say("Couldn't save on this phone. Your words are still in the box.");
    } finally {
      saving = false;
    }
  }

  async function ask(which: number | 'all' | 'file') {
    confirming = which;
    await focusId('confirm-q');
  }
  async function cancel() {
    const which = confirming;
    confirming = null;
    await focusId(which === 'all' ? 'delete-all' : which === 'file' ? 'export' : `del-${which}`);
  }

  async function remove(id: number) {
    try {
      if (reading === id) stopReading();
      await deleteEntry(id);
      confirming = null;
      await load();
      await say('Entry deleted from this phone.');
      await focusId('past');
    } catch {
      await say("Couldn't delete that entry. It is still here.");
    }
  }

  async function removeAll() {
    stopReading();
    const gone = await wipeJournal();
    confirming = null;
    if (gone) { card = null; text = ''; prompt = null; kept = { prompt: null, text: '' }; }
    await load();
    await say(gone ? 'Your journal is deleted from this phone.' : "Couldn't delete your journal. Close the app's other tabs and try again. Nothing was deleted.");
    await focusId('past');
  }

  async function download() {
    confirming = null;
    const blob = new Blob([exportText(entries)], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-journal.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000); // slow phones need time to read it
    await say('Your journal file should download now: my-journal.txt.');
    await focusId('export');
  }

  /** F100 (BM-11): the phone reads one entry aloud. Only a voice that lives on this phone is used, so his words are not
   *  sent anywhere to be spoken; where the phone has none, the page says so. One entry at a time; Stop is the same button. */
  let reading = $state<number | null>(null);
  let voiceNote = $state('');
  async function readAloud(e: Entry) {
    if (reading === e.id) { stopReading(); return; }
    const go = () => speakLines(spokenParts(e.text), loadAccess(), { lang: 'en', userContent: true, onEnd: () => { if (reading === e.id) reading = null; } });
    let r = go();
    if (r.reason === 'no-voice') { // F156: the phone may not have listed its voices yet; the same button stops the wait
      stopSpeaking(); reading = e.id; voiceNote = '';
      const here = await voicesKnown();
      if (reading !== e.id) return;
      if (!here) { reading = null; return; }
      r = go();
    }
    reading = r.ok ? e.id : null;
    voiceNote = r.ok ? '' : r.reason === 'no-voice'
      ? "This phone has no voice of its own for English, so it can't read this aloud. We don't send your words away to be read."
      : "This phone can't read aloud.";
  }
  function stopReading() { stopSpeaking(); reading = null; }
  onDestroy(() => { if (typeof window !== 'undefined') stopReading(); });

  /** BM-12 "Not now": the card goes; his entry is already saved. Focus lands on his list, never nowhere. */
  async function notNow() { card = null; await focusId('past'); }

  /** quick exit (spec §4 "his control"): leave without a Back step into the journal */
  let leaving = $state(false);
  async function leave() {
    if (leaving) return;
    stopSpeaking(); reading = null; // the voice stops first: nobody hears another word
    leaving = true; // F150: his words are off the screen first; only then does it wait for them to reach the phone
    (document.activeElement as HTMLElement | null)?.blur(); // the keyboard goes too
    const safe = storing.then(keepNow);
    await Promise.race([safe, new Promise((r) => setTimeout(r, 2000))]); // a save that never ends holds him no longer than this
    location.replace('/');
  }
</script>

<svelte:head><title>{leaving ? '' : 'Journal · '}Men's Conference SA</title><meta name="description" content="A private journal that stays on your phone, stored encrypted." /></svelte:head>

<HelpLink />
<LookPage>
{#if leaving}
<main><p role="status">One moment…</p></main>
{:else}
<main class="journal" data-screen-code="N119" data-state={view} data-draft={draft}>
  <div class="top">
    <h1>Journal</h1>
    <button type="button" class="lk-btn ghost sm" onclick={leave}>Leave now</button>
  </div>
  <p class="lede">{PRIVACY_NOTE}</p>
  <p class="lede">{CHECK_NOTE}</p>

  <form onsubmit={save}>
    <fieldset class="prompts">
      <legend>A prompt, if you want one</legend>
      {#each PROMPTS as p (p)}
        <button type="button" class="lk-chip" aria-pressed={prompt === p} onclick={() => pick(p)}>{p}</button>
      {/each}
    </fieldset>
    <label for="entry">{prompt ?? 'Write what you want'}</label>
    <textarea id="entry" bind:this={box} bind:value={text} rows="5" aria-invalid={empty} aria-describedby="journal-status" readonly={saving}></textarea>
    <button type="submit" class="lk-btn wide" disabled={saving || !mounted}>{saving ? 'Saving…' : 'Save to this phone'}</button>
    {#if shared && text === shared.whole && !saving}<button type="button" class="lk-btn ghost wide" onclick={leaveOut}>Leave it out</button>{/if}
  </form>

  <p id="journal-status" class="status" role="status" aria-live="polite">{status}</p>

  {#if card}
    <aside class="card" data-plain="" aria-labelledby="heavy-title">
      <p id="heavy-title" class="card-title">{card.title}</p>
      <p>{card.note}</p>
      <!-- BM-12 (F98): the numbers are on the card itself, from the list kept with the app, so they show with no signal -->
      <PlainNumbersBlock heading="Call or message now" showCopy={false} />
      <a href={card.href} data-sveltekit-reload>{card.helpLabel}</a>
      <a class="plan" href="/safety-plan">My safety plan</a>
      <button type="button" class="not-now" onclick={notNow}>Not now</button>
    </aside>
  {/if}

  <section aria-labelledby="past">
    <h2 id="past" tabindex="-1">On this phone</h2>
    <p class="small">{BACKUP_LINE}</p>
    <a class="about-backup" href="/settings/backup">About backup</a>
    {#if view === 'loading'}
      <p>Opening your journal on this phone…</p>
    {:else if view === 'unavailable'}
      <p>This browser won't let the app keep anything on the phone (private browsing can do this), so the journal can't open here. Nothing you wrote was sent anywhere.</p>
    {:else if entries.length === 0}
      <p>Nothing written yet. Write a line when you want: it stays here, and only you see it.</p>
    {:else}
      {#if unreadable}<p>{unreadable} older {unreadable === 1 ? 'entry' : 'entries'} could not be opened on this phone.</p>{/if}
      <p class="small">"Read it to me" plays through this phone's speaker or earphones. People near you can hear it.</p>
      {#if voiceNote}<p id="voice-note" role="status">{voiceNote}</p>{/if}
      <ul>
        {#each entries as e (e.id)}
          <li>
            <p class="meta"><time datetime={new Date(e.at).toISOString()}>{when(e.at)}</time>{#if e.prompt} · {e.prompt}{/if}</p>
            <p class="text">{e.text}</p>
            {#if confirming === e.id}
              <p id="confirm-q" tabindex="-1">Delete this entry? It can't be brought back.</p>
              <button type="button" class="lk-btn ghost sm" onclick={() => remove(e.id)}>Yes, delete this entry</button>
              <button type="button" class="lk-btn ghost sm" onclick={cancel}>Keep it</button>
            {:else}
              <button type="button" class="lk-btn ghost sm" data-read={e.id} aria-label="{reading === e.id ? 'Stop reading' : 'Read it to me'}, {when(e.at)}" onclick={() => readAloud(e)}>{reading === e.id ? 'Stop reading' : 'Read it to me'}</button>
              <button type="button" class="lk-btn ghost sm" id="del-{e.id}" aria-label="Delete this entry, {when(e.at)}" onclick={() => ask(e.id)}>Delete this entry</button>
            {/if}
          </li>
        {/each}
      </ul>
      <div class="all">
        {#if confirming === 'file'}
          <p id="confirm-q" tabindex="-1">The file is not locked. Anyone who can open your phone's files can read it, and deleting your journal here won't delete the file.</p>
          <button type="button" class="lk-btn ghost sm" onclick={download}>Yes, make the file</button>
          <button type="button" class="lk-btn ghost sm" onclick={cancel}>Not now</button>
        {:else}
          <button type="button" class="lk-btn ghost sm" id="export" onclick={() => ask('file')}>Export to a file</button>
        {/if}
        {#if confirming === 'all'}
          <p id="confirm-q" tabindex="-1">Delete every entry, and anything in the box above, from this phone? It can't be brought back.</p>
          <button type="button" class="lk-btn ghost sm" onclick={removeAll}>Yes, delete my journal</button>
          <button type="button" class="lk-btn ghost sm" onclick={cancel}>Keep it</button>
        {:else}
          <button type="button" class="lk-btn ghost sm" id="delete-all" onclick={() => ask('all')}>Delete my whole journal</button>
        {/if}
      </div>
    {/if}
  </section>
  <p class="links"><a href="/">Back to the app</a> <a href="/tools">Tools</a> <a href="/journal/send">A professional asks for entries</a> <a href="/better-man/journal/privacy">Who can see my journal?</a></p>
</main>
{/if}
</LookPage>

<style>
  /* F150: nothing of the journal is seen or read out while his words are kept; the help route stays */
  .top { display: flex; align-items: end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .meta { margin: 0; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .about-backup { display: inline-flex; align-items: center; align-self: flex-start; min-height: 48px; }
  .journal :is(.top, li, .all) .lk-btn { width: auto; }
  form, section { display: flex; flex-direction: column; gap: 12px; }
  .prompts { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .prompts legend { padding: 0; margin-bottom: 8px; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .lk-chip[aria-pressed='true'] { background: var(--w-ember); color: var(--w-on-ember); }
  .status { margin: 0; min-height: 1.5em; font-weight: 700; }
  .card { border: 2px solid var(--t-text); border-radius: 3px; padding: 12px 14px; background: var(--t-surface); color: var(--t-text); font-family: system-ui, sans-serif; } /* a help card: plain */
  .card p { margin: 0 0 6px; }
  .card-title { font-weight: 700; }
  .card .plan { margin-left: 16px; }
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; }
  .not-now { display: block; min-height: 48px; margin-top: 4px; padding: 0 14px; border: 1.5px solid var(--t-text); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font: 700 calc(15px * var(--access-text, 1)) / 1.2 system-ui, sans-serif; cursor: pointer; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
  .text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; max-width: 100%; }
  .all { display: flex; flex-wrap: wrap; gap: 8px; }
  .all p { flex-basis: 100%; margin: 0; }
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
