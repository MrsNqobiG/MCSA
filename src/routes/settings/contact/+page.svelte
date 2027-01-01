<!-- F38 (ST-27) Contact us. The design's words, except "We answer within two working days": nobody on staff owns that promise yet,
     so it is not made (for the operator). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { MAX_WORDS, TOPICS, type Topic } from '$lib/contact-topics';
  import { actSafe, dropNote, mark, notesWaiting, onlyFor, onPhone, sendLater } from '$lib/message-store';
  import { read, send } from '$lib/recovered-client';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  type Note = { id: string; topic: Topic; words: string; at: string; ref: string; answer: string | null; answeredAt: string | null; lost?: boolean; forGood?: boolean };
  type Waits = Awaited<ReturnType<typeof notesWaiting>>[number];
  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let notes = $state<Note[]>([]), waiting = $state<Waits[]>([]), who = '';
  let canWrite = $state(true); // L942: false where our server has no key now, so no note can be taken
  let old = $state(false); // no answer: what he sent before can't be shown, but he can still write
  let topic = $state<Topic | ''>(''), words = $state(''), sent = $state(''), ref = '', tried = '', busy = $state(false), said = $state(''), bad = $state(false), sure = $state<string | number>('');
  let line = $state<HTMLElement>(), mine = $state<HTMLElement>();
  const when = (at: string | number) => FMT_DATE_TIME.format(new Date(at));

  async function load() {
    const at = mark();
    await sendLater(fetch).catch(() => {}); // what waits goes first, so the list has it
    const r = await read(fetch, '/api/contact');
    if (r.state === 'signed_out') { await onlyFor(null).catch(() => {}); view = 'signed_out'; return; }
    if (r.state === 'ok') { who = String(r.body.me); canWrite = r.body.canWrite !== false; notes = r.body.notes as Note[]; old = false; await onlyFor(who, at).catch(() => {}); }
    else { who ||= (await onPhone().catch(() => null))?.who ?? ''; old = true; if (!who) { view = 'error'; return; } }
    waiting = await notesWaiting(who, old ? [] : notes.map((n) => n.ref)).catch(() => []);
    view = 'ok';
  }
  onMount(load);
  const tell = (what: string, wrong = false) => { said = what; bad = wrong; setTimeout(() => line?.focus()); };

  async function go(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (!topic) return tell('Pick what it is about first.', true);
    if (!words.trim()) return tell('Write what happened first.', true);
    busy = true; said = '';
    if (tried !== topic + words) { tried = topic + words; ref = crypto.randomUUID(); } // the same note sent again after a lost answer counts once; a changed one is new
    const r = await actSafe(fetch, { kind: 'note', who, at: Date.now(), ref, topic, words: words.trim() });
    busy = false;
    if (r.state === 'done' || r.state === 'waits') {
      sent = words; words = topic = tried = '';
      tell(r.state === 'done' ? 'Sent. A person will read it. The answer comes here.'
        : r.reason === 'too_many' ? 'Not sent yet. Five of yours are waiting for an answer. This one is kept on this phone. Open this page after an answer and it goes.'
        : r.reason === 'offline' ? 'Not sent yet. It is kept on this phone and goes when there is signal.'
        : 'Not sent yet. MCSA could not take it now. It is kept on this phone and tries again.');
      return void load();
    }
    tell(r.reason === 'signed_out' ? 'You are signed out, so it was not sent. Copy your words, sign in, and send again.'
      : r.reason === 'other_man' ? 'Another man is signed in on this phone now, so it was not sent.'
      : r.state === 'unkept' ? "MCSA didn't answer, and this phone could not keep it. Your words are still here. Send again when you have signal: it only counts once."
      : 'That did not go. Your words are still here. Try again.', true);
  }
  async function back(id: number) {
    if (busy) return;
    busy = true;
    const gone = await dropNote(fetch, who, id).catch(() => null);
    busy = false;
    if (gone === null) return tell('That did not work. It may still go. Try again.', true);
    tell(gone === 'never' ? 'Taken back. It was not sent.' : gone === 'done' ? 'Taken back. MCSA has none of it.'
      : "Taken back. If it had already reached us, it is deleted as soon as there is an answer.");
    void load();
  }
  async function remove(id: string) {
    if (busy) return;
    if (sure !== id) { sure = id; return; }
    busy = true;
    const r = await send(fetch, 'DELETE', '/api/contact', { id, as: who });
    busy = false;
    sure = '';
    if (r.ok) { notes = notes.filter((n) => n.id !== id); setTimeout(() => mine?.focus()); if (!r.body.deleted) void load(); }
    else if (r.reason === 'other_man') tell('Another man is signed in on this phone now. Nothing was deleted.', true);
    else tell('That did not work. It may still be there. Try again.', true);
  }
</script>

<svelte:head><title>Contact us · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="contact" data-screen-code="ST-27" data-state={view}>
    <h1>Say it to us.</h1>
    {#if view !== 'ok'}<PageState state={view} what="your messages to us" retry={() => { view = 'loading'; void load(); }} />
    {:else}
      <p class="lede">A person reads every one of these.</p>
      <p class="now">If you need help right now, don't wait for us. <a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
      <form onsubmit={go}>
        <fieldset>
          <legend>What is it about?</legend>
          <div class="chips">{#each Object.entries(TOPICS) as [key, name] (key)}<label class="chip"><input type="radio" name="topic" value={key} bind:group={topic} /><span>{name}</span></label>{/each}</div>
        </fieldset>
        {#if topic === 'person'}<p class="small">To report a post or a man, use Report on his post or his page. A moderator sees that sooner.</p>{/if}
        <label for="contact-words">Tell us what happened</label>
        <textarea id="contact-words" rows="6" maxlength={MAX_WORDS} aria-describedby="contact-cant" readonly={busy} bind:value={words}></textarea>
        <HeavyOffer text={words} verb="send" />
        <p class="small" id="contact-cant">What we can't do here: give medical or legal advice, act on an emergency, or reach someone on your behalf.</p>
        <button class="lk-btn wide" aria-disabled={busy}>{busy ? 'One moment…' : 'Send'}</button>
      </form>
      <p class="said" class:bad role={bad ? 'alert' : 'status'} tabindex="-1" bind:this={line}>{said}</p>

      <h2 tabindex="-1" bind:this={mine}>What you sent</h2>
      {#if waiting.length}
        <ul>
          {#each waiting as w (w.id)}
            <li>
              <p class="lk-meta">{TOPICS[w.topic as Topic]} · {w.no ? 'Not sent: MCSA could not take it' : 'Not sent yet'}</p>
              <p class="words">{w.words}</p>
              <button class="lk-btn ghost" aria-label="Take back: {TOPICS[w.topic as Topic]}, {when(w.at)}" onclick={() => back(w.id)}>Take back</button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if old}<p>We can't show what you sent before without signal.</p><button class="lk-btn ghost" onclick={() => void load()}>Try again</button>
      {:else if notes.length}
        <ul>
          {#each notes as n (n.id)}
            <li>
              <p class="lk-meta">{TOPICS[n.topic]} · {when(n.at)}</p>
              <p class="words">{n.words}</p>
              {#if n.answer}<div class="answer"><p class="lk-meta">MCSA answered · {when(n.answeredAt ?? n.at)}</p><p class="words">{n.answer}</p></div>
              {:else if n.forGood}<p>We lost these words for good, so nobody can answer them. The fault is ours. {canWrite ? 'Please write it again.' : "We can't take a new one now either. Please try later."}</p><!-- ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
              {:else if n.lost}<p>We can't open this one now, so nobody can answer it yet. The fault is ours. {canWrite ? 'You can write it again.' : "We can't take a new one now either. Please try later."}</p><!-- ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
              {:else}<p class="lk-meta">Waiting for a person.</p>{/if}
              <button class="lk-btn ghost" aria-label="{sure === n.id ? 'Yes, delete it for good' : 'Delete'}: {TOPICS[n.topic]}, {when(n.at)}" onclick={() => remove(n.id)}>{sure === n.id ? 'Yes, delete it for good' : 'Delete'}</button>
            </li>
          {/each}
        </ul>
      {:else if !waiting.length}<p>Nothing yet.</p>{/if}
    {/if}
    <p><a class="back" href="/settings/about">About MCSA</a></p>
  </main>
</LookPage>

<style>
  .contact, form { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, h2 { margin: 0; overflow-wrap: anywhere; }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend, form > label { font-weight: 700; margin-bottom: 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; display: inline-flex; align-items: center; gap: 8px; padding: 0 14px; border-radius: 3px; background: var(--t-surface); box-shadow: inset 0 0 0 1px var(--t-line); }
  .chip:has(input:checked) { box-shadow: inset 0 0 0 2px var(--t-text); font-weight: 700; }
  .chip input { width: 20px; height: 20px; margin: 0; }
  .small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); line-height: 1.5; }
  .words { white-space: pre-wrap; }
  .said:focus, h2:focus { outline: none; }
  .said.bad { font-weight: 700; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
  .answer { display: flex; flex-direction: column; gap: 6px; }
  .now a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; font-weight: 700; }
</style>
