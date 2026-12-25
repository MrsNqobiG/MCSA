<script lang="ts">
  // L430 — Better Man → Journal (N119; Better Me Journal spec §4). Private, encrypted on this phone, works offline,
  // nothing sent. Help comes first. The heavy-words card is his alone: nothing is sent, flagged or read by anyone.
  // States, as the 7 Nov rules ask: loading (words), empty (what is missing, why, a way out), saving, saved, a specific
  // error. Focus never falls to the page body when a button removes itself (review, L430).
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import { PROMPTS, PRIVACY_NOTE, CHECK_NOTE, BACKUP_LINE, journalCheck, exportText, newestFirst, when } from '$lib/journal.js';
  import { addEntry, listEntries, deleteEntry, wipeJournal } from '$lib/journal-store.js';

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
  let confirming = $state<number | 'all' | null>(null);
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
  onMount(() => { mounted = true; load(); });

  function pick(p: string) {
    prompt = prompt === p ? null : p;
    box?.focus();
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (saving) return;
    if (!text.trim()) { empty = true; await say('Write something first. Even one line is fine.'); box?.focus(); return; }
    empty = false;
    saving = true;
    const words = text;
    try {
      await addEntry({ prompt, text: words });
      card = journalCheck(words).card; // on this phone only; never stored with the entry
      text = '';
      prompt = null;
      await load();
      await say(card ? 'Saved on this phone. A help card is below.' : 'Saved on this phone.');
    } catch {
      await say("Couldn't save on this phone. Your words are still in the box.");
    } finally {
      saving = false;
    }
  }

  async function ask(which: number | 'all') {
    confirming = which;
    await focusId('confirm-q');
  }
  async function cancel() {
    const which = confirming;
    confirming = null;
    await focusId(which === 'all' ? 'delete-all' : `del-${which}`);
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
    if (gone) card = null;
    await load();
    await say(gone ? 'Your journal is deleted from this phone.' : "Couldn't delete your journal. Close the app's other tabs and try again. Nothing was deleted.");
    await focusId('past');
  }

  async function download() {
    const blob = new Blob([exportText(entries)], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-journal.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000); // slow phones need time to read it
    await say('Your journal file should download now: my-journal.txt.');
  }

  /** quick exit (spec §4 "his control"): leave without a Back step into the journal */
  function leave() {
    location.replace('/');
  }
</script>

<svelte:head><title>Journal · Men's Conference SA</title></svelte:head>

<HelpLink />
<main class="journal">
  <div class="top">
    <h1>Journal</h1>
    <button type="button" class="leave" onclick={leave}>Leave now</button>
  </div>
  <p class="lede">{PRIVACY_NOTE}</p>
  <p class="lede">{CHECK_NOTE}</p>

  <form onsubmit={save}>
    <fieldset class="prompts">
      <legend>A prompt, if you want one</legend>
      {#each PROMPTS as p (p)}
        <button type="button" class="chip" aria-pressed={prompt === p} onclick={() => pick(p)}>{p}</button>
      {/each}
    </fieldset>
    <label for="entry">{prompt ?? 'Write what you want'}</label>
    <textarea id="entry" bind:this={box} bind:value={text} rows="5" aria-invalid={empty} aria-describedby="journal-status"></textarea>
    <button type="submit" class="primary" disabled={saving || !mounted}>{saving ? 'Saving…' : 'Save to this phone'}</button>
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
    <p class="small">{BACKUP_LINE} <a class="about-backup" href="/settings/backup">About backup</a></p>
    {#if view === 'loading'}
      <p>Opening your journal on this phone…</p>
    {:else if view === 'unavailable'}
      <p>This browser won't let the app keep anything on the phone (private browsing can do this), so the journal can't open here. Nothing you wrote was sent anywhere.</p>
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
              <button type="button" onclick={() => remove(e.id)}>Yes, delete this entry</button>
              <button type="button" onclick={cancel}>Keep it</button>
            {:else}
              <button type="button" id="del-{e.id}" aria-label="Delete this entry, {when(e.at)}" onclick={() => ask(e.id)}>Delete this entry</button>
            {/if}
          </li>
        {/each}
      </ul>
      <div class="all">
        <button type="button" onclick={download}>Export to a file</button>
        {#if confirming === 'all'}
          <p id="confirm-q" tabindex="-1">Delete every entry from this phone? It can't be brought back.</p>
          <button type="button" onclick={removeAll}>Yes, delete my journal</button>
          <button type="button" onclick={cancel}>Keep it</button>
        {:else}
          <button type="button" id="delete-all" onclick={() => ask('all')}>Delete my whole journal</button>
        {/if}
      </div>
    {/if}
  </section>
  <p class="links"><a href="/">Back to the app</a> <a href="/tools">Tools</a></p>
</main>

<style>
  .journal { max-width: 560px; margin: 0 auto; padding: 12px 16px 32px; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  h1 { font-size: 26px; margin: 8px 0; }
  h2 { font-size: 19px; margin: 24px 0 8px; }
  .lede, .small, .meta { color: var(--muted); font-size: 15px; }
  .about-backup { display: inline-flex; align-items: center; min-height: 48px; color: var(--ink); font-weight: 700; }
  form { display: flex; flex-direction: column; gap: 10px; }
  .prompts { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .prompts legend { font-size: 15px; margin-bottom: 6px; }
  label { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; font-size: 17px; padding: 10px; border: 1.5px solid var(--line); border-radius: 3px; background: var(--white); color: var(--ink); }
  button { min-height: 48px; padding: 0 16px; font: inherit; font-weight: 600; border: 1.5px solid var(--ink); border-radius: 3px; background: var(--white); color: var(--ink); cursor: pointer; }
  button:disabled { cursor: wait; }
  .chip[aria-pressed='true'] { background: var(--ink); color: var(--white); }
  .primary { background: var(--ink); color: var(--white); }
  .status { min-height: 1.4em; font-weight: 600; }
  .card { border: 2px solid var(--ink); border-radius: 3px; padding: 12px 14px; background: var(--white); color: var(--ink); font-family: system-ui, sans-serif; }
  .card-title { font-weight: 700; font-size: 17px; margin: 0 0 6px; }
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--ink); }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 14px; }
  li { border-top: 1.5px solid var(--line); padding-top: 10px; }
  .text { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 17px; }
  li button, .all button { margin: 4px 8px 4px 0; }
  .all { margin-top: 16px; }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--ink); }
</style>
