<!-- G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  // L430 — Better Man → Journal (N119; Better Me Journal spec §4). Private, encrypted on this phone, works offline,
  // nothing sent. Help comes first. The heavy-words card is his alone: nothing is sent, flagged or read by anyone.
  // States, as the 7 Nov rules ask: loading (words), empty (what is missing, why, a way out), saving, saved, a specific
  // error. Focus never falls to the page body when a button removes itself (review, L430).
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import ReadAloud from '$lib/ReadAloud.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { PROMPTS, PRIVACY_NOTE, CHECK_NOTE, BACKUP_LINE, journalCheck, exportText, newestFirst, when } from '$lib/journal.js';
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
  let keeping: Promise<unknown> = Promise.resolve(); // G80: what is still being written to the phone, so leaving can wait for it
  function keepNow(): Promise<unknown> {
    clearTimeout(timer);
    const his = onlyStart() ? '' : text; // erased back to the start: what he took out goes too
    if (saving || (his === kept.text && (!his || prompt === kept.prompt))) return keeping;
    kept = { prompt, text: his };
    return (keeping = keepDraft(kept).catch(() => {})); // storage refused: the box still has his words, and Save says so
  }
  $effect(() => { void text; void prompt; if (!mounted) return; clearTimeout(timer); timer = setTimeout(keepNow, 300); });
  // F40: from "Want to talk about it?" the box has a start. On its own it is not his words: never kept, never saved, and not there again on Back or a reload.
  const START = 'What is on my mind today: ', onlyStart = () => text.trim() === START.trim();
  onMount(() => {
    const q = new URLSearchParams(location.search), started = q.has('start'), shared = q.has('shared');
    if (started || shared) history.replaceState(history.state, '', location.pathname);
    void (async () => {
      await load();
      const d = view === 'ready' ? await loadDraft().catch(() => null) : null;
      if (d) { kept = d; prompt ??= d.prompt; text = text ? `${d.text}\n${text}` : d.text; // what he typed while it opened goes after it
        await say('Your unsaved words are still here.'); }
      else if (view === 'ready' && !text && started) text = START;
      if (shared) {
        fromApp = await takeShared();
        if (fromApp) text = text ? `${text}\n${fromApp}` : fromApp;
        await say(fromApp ? 'What you shared is in the box. Save it, or leave it out.' : 'What you shared did not arrive here. Share it again from the other app.');
      }
      mounted = true;
    })();
    const away = () => { if (document.visibilityState === 'hidden') void keepNow(); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); void keepNow(); };
  });

  // BM-42 (L1131): what he shared from another app. The phone's own worker holds it for this page alone (src/service-worker.ts)
  let fromApp = $state('');
  const takeShared = () => new Promise<string>((done) => {
    const c = new MessageChannel();
    c.port1.onmessage = (e) => done(String(e.data));
    setTimeout(done, 3000, '');
    navigator.serviceWorker?.controller?.postMessage('take-shared', [c.port2]);
  });
  function leaveOut() { text = text.replace(fromApp, '').trim(); fromApp = ''; void say('Left out.'); box?.focus(); }

  function pick(p: string) {
    prompt = prompt === p ? null : p;
    box?.focus();
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (saving) return;
    if (!text.trim() || onlyStart()) { empty = true; await say('Write something first. Even one line is fine.'); box?.focus(); return; }
    empty = false;
    saving = true;
    const words = text;
    try {
      await addEntry({ prompt, text: words });
      card = journalCheck(words).card; // on this phone only; never stored with the entry
      text = fromApp = '';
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

  /** BM-11 (L1130): the entry being read to him, by the phone's own voice */
  let hearing = $state<number | null>(null);
  const sentences = (t: string) => t.match(/[^.!?\n]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [t];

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

  /** quick exit (spec §4 "his control"): leave without a Back step into the journal. G80: his words are off the screen at
   *  once; then the phone gets up to two seconds to finish keeping them, since leaving the page stops that half-way. */
  let leaving = $state(false);
  async function leave() {
    if (leaving) return;
    leaving = true;
    await Promise.race([keepNow(), new Promise((r) => setTimeout(r, 2000))]);
    location.replace('/');
  }
</script>

<svelte:head><title>{leaving ? '' : 'Journal · '}Men's Conference SA</title><meta name="description" content="A private journal that stays on your phone, stored encrypted. No person and no AI reads it." /></svelte:head>

<HelpLink />
<LookPage>
{#if leaving}
<main><p role="status">One moment…</p></main>
{:else}
<main class="journal lk-open" data-screen-code="N119" data-state={view}>
  <div class="top">
    <h1>Journal</h1>
    <button type="button" class="lk-btn ghost sm" onclick={leave}>Leave now</button>
  </div>
  <p class="lede">{PRIVACY_NOTE}</p>
  <p class="lede">{CHECK_NOTE}</p>

  <form onsubmit={(e) => { if (saving) e.preventDefault(); else keeping = Promise.all([keeping, save(e)]); }}>
    <fieldset class="prompts">
      <legend>A prompt, if you want one</legend>
      {#each PROMPTS as p (p)}
        <button type="button" class="lk-chip" aria-pressed={prompt === p} onclick={() => pick(p)}>{p}</button>
      {/each}
    </fieldset>
    <label for="entry">{prompt ?? 'Write what you want'}</label>
    <textarea id="entry" bind:this={box} bind:value={text} rows="5" aria-invalid={empty} aria-describedby="journal-status" readonly={saving}></textarea>
    <button type="submit" class="lk-btn wide" disabled={saving || !mounted}>{saving ? 'Saving…' : 'Save to this phone'}</button>
    {#if fromApp}<button type="button" class="lk-btn ghost wide" onclick={leaveOut}>Leave out what I shared</button>{/if}
  </form>

  <p id="journal-status" class="status" role="status" aria-live="polite">{status}</p>

  {#if card}
    <aside class="card" data-plain="" aria-labelledby="heavy-title">
      <p id="heavy-title" class="card-title">{card.title}</p>
      <p>{card.note}</p>
      <a href={card.href} data-sveltekit-reload>{card.helpLabel}</a>
    </aside>
  {/if}

  <section aria-labelledby="past">
    <h2 id="past" tabindex="-1">On this phone</h2>
    <p class="small">{BACKUP_LINE}</p>
    <a class="about-backup" href="/settings/backup">About backup</a>
    {#if view === 'loading'}
      <p>Opening your journal on this phone…</p>
    {:else if view === 'unavailable'}
      <p><StillClearing stores={['mcsa-journal']}>This browser won't let the app keep anything on the phone (private browsing can do this), so the journal can't open here. Nothing you wrote was sent anywhere.</StillClearing></p>
    {:else if entries.length === 0}
      <p>Nothing written yet. Write a line when you want: it stays here, and only you see it.</p>
    {:else}
      {#if unreadable}<p>{unreadable} older {unreadable === 1 ? 'entry' : 'entries'} could not be opened on this phone.</p>{/if}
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
              {#if hearing === e.id}<ReadAloud lines={sentences(e.text)} label="Read it again" his start />
              {:else}<button type="button" class="lk-btn ghost sm" aria-label="Read aloud, the entry of {when(e.at)}" onclick={() => (hearing = e.id)}>Read aloud</button>{/if}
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
  <p class="links"><a href="/">Back to the app</a> <a href="/tools">Tools</a> <a href="/better-man/journal/privacy">Who can see my journal?</a></p>
</main>
{/if}
</LookPage>

<style>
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
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
  li { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
  .text { margin: 0; font-size: calc(18px * var(--lk-a)); line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; max-width: 100%; }
  .all { display: flex; flex-wrap: wrap; gap: 8px; }
  .all p { flex-basis: 100%; margin: 0; }
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-width: 48px; min-height: 48px; }
</style>
