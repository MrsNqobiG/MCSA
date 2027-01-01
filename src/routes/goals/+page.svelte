<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  // L431 — Better Man → My goals (N91 My goals, N92 Set a goal + if-then step; Brotherhood Growth spec §3). Private and
  // encrypted on this phone, works offline, nothing sent. Done / Not today / Change the step; no run counts, no loss;
  // "days you showed up"; pause with one tap; the Sunday look-back. Help first. States: loading, empty, saving, saved,
  // a specific error; focus never falls to the page body when a button removes itself. Every change is made to the goal
  // as stored NOW (changeGoal), so another tab's answers are never undone (L431 review).
  // L433: a goal stays on this phone UNLESS he explicitly shares it with his grootman (the one network call here).
  import { onMount, tick as settle } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { THEMES, newGoal, ifThen, tick, changeStep, setPaused, daysShowedUp, dayOf, lookBackDue, type LookBack } from '$lib/goals.js';
  import { loadGoals, addGoal, changeGoal, deletePlan, forgetOldWords } from '$lib/goals-store.js';
  // L433: the ONE thing a goal can do off the phone — a man may opt to share ONE goal with his grootman to co-sign it.
  // Nothing else is ever sent. The share needs his explicit yes (the consent wording below); the server records it.
  import { loadCopies, copiesOf, takeBackCopies, type Copies, type Share } from '$lib/shares-client';
  import { signedInHint } from '$lib/offline-queue.js';
  import type { SubmitFunction } from './$types';
  import grootman from '../../../config/grootman.v0.json';

  type Goal = ReturnType<typeof newGoal>;
  type Row = { id: number; goal: Goal };
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let rows = $state<Row[]>([]);
  let unreadable = $state(0);
  let lastLookBack = $state<LookBack | null>(null);
  let oldWords = $state<LookBack[]>([]); // look-backs from before F16
  let today = $state(dayOf(Date.now())); // re-read on every load and when he comes back to the page (past midnight)
  let status = $state('');
  let busy = $state(false);
  let adding = $state(false);
  let form = $state({ theme: '', title: '', when: '', will: '' });
  let formError = $state('');
  let editing = $state<number | null>(null);
  let edit = $state({ when: '', will: '' });
  let editError = $state('');
  let confirming = $state<number | null>(null);
  // L433: the goals he has shared come from the server after the page opens; sharing and stopping are form actions below.
  let copies = $state<Copies>({ state: 'signed_out', hasGrootman: false, shares: [], backers: [] });
  let copyLeft = $state(false); // a copy another man has could not be taken back
  const sharedByTitle = $derived(new Map<string, Share>(copies.shares.map((c) => [c.title, c])));
  /** the server's answer goes in the one live line, so a later message is never hidden behind it */
  const sendShare: SubmitFunction = () => async ({ result, update }) => {
    if (result.type === 'error') { await say("MCSA didn't answer, so we can't say if that changed. Check your signal and load this page again."); return; }
    await update({ reset: result.type === 'success' });
    copies = await loadCopies();
    if (result.type === 'success' || result.type === 'failure') await say(String(result.data?.message ?? ''));
    await focusId('my-goals');
  };
  const showedUp = $derived(daysShowedUp(rows.map((r) => r.goal)));
  const theme = (id: string) => THEMES.find((t) => t.id === id);

  async function say(words: string) { status = ''; await settle(); status = words; }
  async function focusId(id: string) { await settle(); document.getElementById(id)?.focus(); }

  async function load() {
    today = dayOf(Date.now());
    try {
      const r = await loadGoals();
      rows = r.goals.sort((a, b) => a.goal.created - b.goal.created);
      unreadable = r.unreadable;
      lastLookBack = r.lastLookBack;
      oldWords = r.oldWords;
      view = 'ready';
    } catch {
      view = 'unavailable';
    }
  }
  onMount(() => {
    load();
    void loadCopies().then((c) => (copies = c));
    const back = () => { if (document.visibilityState === 'visible' && dayOf(Date.now()) !== today) load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  });

  /** one guarded write; returns whether it worked */
  async function write(job: () => Promise<unknown>, ok: string, fail: string): Promise<boolean> {
    if (busy) return false;
    busy = true;
    try {
      await job();
      await load();
      await say(ok);
      return true;
    } catch (e) {
      await load();
      await say((e as Error).message === 'gone' ? 'That goal was deleted on this phone in another tab. Nothing was saved.' : fail);
      return false;
    } finally { busy = false; }
  }

  async function openForm() { adding = true; formError = ''; await focusId('add-title'); }

  async function create(e: SubmitEvent) {
    e.preventDefault();
    let g: Goal;
    try { g = newGoal(form); } catch (err) { formError = (err as Error).message; await focusId('goal-error'); return; }
    formError = '';
    const done = await write(() => addGoal(g), 'Goal saved on this phone.', "Couldn't save on this phone. Your words are still here.");
    if (!done) return;
    form = { theme: '', title: '', when: '', will: '' };
    adding = false;
    await focusId('my-goals');
  }

  async function answer(r: Row, outcome: 'done' | 'not_today') {
    await write(() => changeGoal(r.id, (g) => tick(g, outcome)),
      outcome === 'done' ? 'Done for today. Saved on this phone.' : 'Not today. That is fine: it is saved, and nothing is lost.',
      "Couldn't save that on this phone. Nothing changed.");
    await focusId(`${outcome}-${r.id}`);
  }

  async function startEdit(r: Row) { editing = r.id; edit = { ...r.goal.step }; editError = ''; await focusId(`edit-when-${r.id}`); }
  async function saveEdit(e: SubmitEvent, r: Row) {
    e.preventDefault();
    try { changeStep(r.goal, edit); } catch (err) { editError = (err as Error).message; await focusId(`edit-error-${r.id}`); return; }
    const step = { ...edit };
    // the form closes only once the new step is saved: a failed save keeps his words in it
    if (await write(() => changeGoal(r.id, (g) => changeStep(g, step)), 'New step saved on this phone.', "Couldn't save the new step on this phone. Your words are still in the form.")) {
      editing = null;
      await focusId(`goal-${r.id}`);
    }
  }
  async function cancelEdit(r: Row) { editing = null; await focusId(`change-${r.id}`); }

  async function pauseToggle(r: Row) {
    const pausing = r.goal.status === 'active';
    await write(() => changeGoal(r.id, (g) => setPaused(g, pausing)),
      pausing ? 'Paused. Nothing is lost; pick it up when you want.' : 'Picked up again.', "Couldn't save that on this phone. Nothing changed.");
    await focusId(`pause-${r.id}`);
  }

  async function ask(id: number) { confirming = id; await focusId('confirm-q'); }
  async function keep() { const id = confirming; confirming = null; await focusId(`delete-${id}`); }
  async function remove(id: number) {
    const g = rows.find((r) => r.id === id)?.goal;
    if (!(await write(() => deletePlan(id), 'Goal deleted from this phone.', "Couldn't delete that goal. It is still here."))) return;
    confirming = null;
    await focusId('my-goals');
    if (!g) return;
    // F12: the copies other men have go too. Asked again now: the list may be old, or never have arrived (F131: it starts as
    // "signed out" before the first answer, which used to skip this in silence).
    copies = await loadCopies();
    if (copies.state === 'signed_out') {
      if (await signedInHint().catch(() => null)) { copyLeft = true; await say('Goal deleted from this phone. If you shared it, the other man keeps his copy until you sign in and take it back.'); }
      return;
    }
    const ids = copiesOf(g, rows.map((r) => r.goal), copies);
    copyLeft = copies.state !== 'ok' || !(await takeBackCopies(ids));
    if (copyLeft) await say('Goal deleted from this phone. If you shared it, that copy may still be there.');
    else if (ids.length) { copies = await loadCopies(); await say('Goal deleted, and the copy you shared is taken back.'); }
  }

</script>

<svelte:head><title>My goals · Men's Conference SA</title><meta name="description" content="Set goals for yourself in private. They stay on your phone, stored encrypted, unless you choose to share one with a man you pick." /></svelte:head>

<HelpLink />
<LookPage>
<main class="goals lk-open" data-screen-code="N91" data-state={view}>
  <h1>My goals</h1>
  <p class="lede">Private. Your goals stay on this phone, stored encrypted — nothing is sent, unless you choose to share one with a man you pick. No points to keep up, nothing to lose.</p>

  <p class="status" role="status" aria-live="polite">{status}</p>
  {#if copyLeft}<p><a class="copies" href="/cosign">See the copies other men have</a></p>{/if}

  {#if view === 'loading'}
    <p class="lk-wait">Opening your goals on this phone…</p>
  {:else if view === 'unavailable'}
    <p><StillClearing stores={['mcsa-goals']}>This browser won't let the app keep anything on the phone (private browsing can do this), so your goals can't open here. Nothing was sent anywhere.</StillClearing></p>
  {:else}
    {#if rows.length}<p class="showed"><b>{showedUp}</b> {showedUp === 1 ? 'day' : 'days'} you showed up</p>{/if}
    {#if unreadable}<p>{unreadable} {unreadable === 1 ? 'goal' : 'goals'} could not be opened on this phone.</p>{/if}

    {#if today && lookBackDue(lastLookBack)}<p class="more"><a href="/better-man/lookback">Sunday look-back: two short questions</a></p>{/if}
    {#if oldWords.length}
      <details>
        <summary>Your earlier look-backs</summary>
        <ul>{#each oldWords as l (l)}<li>{l.day}{#if l.worked}{' · '}What worked: {l.worked}{/if}{#if l.next}{' · '}Next step: {l.next}{/if}</li>{/each}</ul>
        {#if confirming === -1}
          <p id="confirm-q" tabindex="-1">Delete these words? They can't be brought back.</p>
          <button type="button" class="lk-btn ghost sm" disabled={busy} onclick={async () => { if (await write(forgetOldWords, 'Your earlier look-backs are deleted.', "Your phone didn't finish that. Try again.")) { confirming = null; await focusId('my-goals'); } }}>Yes, delete them</button>
          <button type="button" class="lk-btn ghost sm" onclick={keep}>Keep them</button>
        {:else}<button type="button" class="lk-btn ghost sm" id="delete--1" onclick={() => ask(-1)}>Delete them</button>{/if}
      </details>
    {/if}

    <section aria-labelledby="my-goals">
      <h2 id="my-goals" tabindex="-1">Your goals</h2>
      {#if rows.length === 0}
        <p>No goals yet. Pick one small thing you want to change, and the first tiny step towards it.</p>
      {:else}
        <ul>
          {#each rows as r (r.id)}
            {@const answered = r.goal.log.find((l) => l.day === today)}
            <li class="goal">
              <p class="meta">{theme(r.goal.theme)?.name}{#if r.goal.status === 'paused'} · {r.goal.reached ? 'reached' : 'paused'}{/if}</p>
              <h3 id="goal-{r.id}" tabindex="-1">{r.goal.title}</h3>
              <p class="step">{ifThen(r.goal.step)}</p>
              {#if r.goal.status === 'active'}
                <p class="today">{answered ? (answered.outcome === 'done' ? 'Today: done.' : 'Today: not today.') : 'Today: not answered yet.'}</p>
                <div class="row">
                  <button type="button" class="lk-btn ghost sm" id="done-{r.id}" aria-describedby="goal-{r.id}" aria-pressed={answered?.outcome === 'done'} onclick={() => answer(r, 'done')}>Done today</button>
                  <button type="button" class="lk-btn ghost sm" id="not_today-{r.id}" aria-describedby="goal-{r.id}" aria-pressed={answered?.outcome === 'not_today'} onclick={() => answer(r, 'not_today')}>Not today</button>
                </div>
              {/if}
              {#if editing === r.id}
                <form class="edit" aria-label="Change the step for: {r.goal.title}" onsubmit={(e) => saveEdit(e, r)}>
                  <label for="edit-when-{r.id}">When (a time or a place)</label>
                  <input id="edit-when-{r.id}" bind:value={edit.when} aria-describedby="edit-error-{r.id}" />
                  <label for="edit-will-{r.id}">I will (one tiny step)</label>
                  <input id="edit-will-{r.id}" bind:value={edit.will} aria-describedby="edit-error-{r.id}" />
                  <p id="edit-error-{r.id}" class="error" tabindex="-1">{editError}</p>
                  <button type="submit" class="lk-btn ghost sm" disabled={busy}>Save the new step</button>
                  <button type="button" class="lk-btn ghost sm" onclick={() => cancelEdit(r)}>Keep the old step</button>
                </form>
              {:else}
                <div class="row">
                  <button type="button" class="lk-btn ghost sm" id="change-{r.id}" aria-describedby="goal-{r.id}" onclick={() => startEdit(r)}>Change the step</button>
                  <button type="button" class="lk-btn ghost sm" id="pause-{r.id}" aria-describedby="goal-{r.id}" onclick={() => pauseToggle(r)}>{r.goal.status === 'active' ? 'Pause this goal' : 'Pick it up again'}</button>
                  {#if confirming === r.id}
                    <p id="confirm-q" tabindex="-1">Delete this goal and its days? It can't be brought back.</p>
                    <button type="button" class="lk-btn ghost sm" onclick={() => remove(r.id)}>Yes, delete this goal</button>
                    <button type="button" class="lk-btn ghost sm" onclick={keep}>Keep it</button>
                  {:else}
                    <button type="button" class="lk-btn ghost sm" id="delete-{r.id}" aria-label="Delete the goal: {r.goal.title}" onclick={() => ask(r.id)}>Delete</button>
                  {/if}
                </div>
              {/if}
              <HeavyOffer text={editing === r.id ? `${edit.when}\n${edit.will}` : ''} verb={null}/>
              <p class="more"><a href="/better-man/plans/{r.id}">Guided journal and co-signers<span class="sr">{' for '}{r.goal.title}</span></a></p>
              {#if sharedByTitle.has(r.goal.title)}
                {@const sh = sharedByTitle.get(r.goal.title)!}
                <div class="shared-note">
                  {#if sh.by === null}<p>You shared this with the grootman you had before.{#if sh.cosignedAt} He co-signed it.{/if} He can't see it now, and nobody else has it.</p>
                  {:else}<p>Shared with your grootman.{#if sh.cosignedAt} He co-signed it.{:else if sh.declinedAt} He can't co-sign this one. Your goal carries on.{/if}</p>{/if}
                  {#if sh.tweak}<p class="share-tweak">He suggested: {sh.tweak}</p>{/if}
                  <form method="POST" action="?/stopShare" use:enhance={sendShare}>
                    <input type="hidden" name="shareId" value={sh.shareId} />
                    <button class="lk-btn ghost sm">{sh.by === null ? 'Delete that copy' : 'Stop sharing'}</button>
                  </form>
                </div>
              {/if}
              {#if r.goal.status === 'active' && copies.state === 'ok' && !sharedByTitle.get(r.goal.title)?.by}
                <details class="share">
                  <summary>Share with my grootman</summary>
                  <form method="POST" action="?/share" use:enhance={sendShare} class="share-form">
                    <p class="share-word">{grootman.consent.wording}</p>
                    <input type="hidden" name="title" value={r.goal.title} />
                    <input type="hidden" name="step" value={ifThen(r.goal.step)} />
                    <input type="hidden" name="days" value={daysShowedUp([r.goal])} />
                    <label class="share-agree"><input type="checkbox" name="consented" required /> {grootman.consent.yes}</label>
                    <button class="lk-btn">Share this goal</button>
                  </form>
                </details>
              {/if}
            </li>
          {/each}
        </ul>
        <p class="small">Stuck? <a href="/?screen=learn">Find a lesson</a>.</p>
      {/if}
    </section>

    {#if adding}
      <form class="add" onsubmit={create} aria-labelledby="add-title">
        <h2 id="add-title" tabindex="-1">Set a goal</h2>
        <fieldset>
          <legend>Theme</legend>
          {#each THEMES as t (t.id)}
            <label class="radio"><input type="radio" name="theme" value={t.id} bind:group={form.theme} /> {t.name}</label>
          {/each}
        </fieldset>
        {#if theme(form.theme)}
          {#if theme(form.theme)?.note}<p class="small">{theme(form.theme)?.note}</p>{/if}
          <fieldset class="starters">
            <legend>Start from one of these, or write your own</legend>
            {#each theme(form.theme)?.starters ?? [] as s (s)}
              <button type="button" class="lk-chip" aria-pressed={form.title === s} onclick={() => (form.title = s)}>{s}</button>
            {/each}
          </fieldset>
        {/if}
        <label for="goal-title">Your goal, in your own words</label>
        <input id="goal-title" bind:value={form.title} aria-describedby="goal-error" />
        <p class="small">The next tiny step, as a plan: "When ___, I will ___."</p>
        <label for="goal-when">When (a time or a place)</label>
        <input id="goal-when" bind:value={form.when} placeholder="after supper" aria-describedby="goal-error" />
        <label for="goal-will">I will (one tiny step)</label>
        <input id="goal-will" bind:value={form.will} placeholder="put my phone away for 15 minutes" aria-describedby="goal-error" />
        <p id="goal-error" class="error" tabindex="-1">{formError}</p>
        <button type="submit" class="lk-btn wide" disabled={busy}>{busy ? 'Saving…' : 'Save my goal'}</button>
      </form>
    {:else}
      <button type="button" class="lk-btn wide" onclick={openForm}>Set a goal</button>
    {/if}
    <HeavyOffer text={`${form.title}\n${form.when}\n${form.will}`} verb={null}/>
  {/if}

  <p class="links"><a href="/">Back to the app</a> <a href="/journal">Journal</a> <a href="/tools">Tools</a></p>
</main>
</LookPage>

<style>
  .goal { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  h3 { margin: 0; font: 500 calc(32px * var(--lk-a)) / 1.1 var(--lk-display); overflow-wrap: anywhere; }
  p { margin: 0; overflow-wrap: anywhere; }
  .meta, .today { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .status { min-height: 1.5em; font-weight: 700; }
  section { display: flex; flex-direction: column; gap: 12px; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
  .add, .lookback { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .row p { flex-basis: 100%; }
  .goals .row .lk-btn { width: auto; flex: 1 1 130px; padding: 10px 12px; }
  form { display: flex; flex-direction: column; gap: 8px; }
  form h2 { margin: 0; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
  legend { padding: 0; font-weight: 700; margin-bottom: 8px; }
  label { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .radio { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 500; }
  input[type='radio'], input[type='checkbox'] { width: 24px; height: 24px; flex: none; accent-color: var(--t-accent); }
  .add input:not([type='radio']), .lookback input, .edit input { background: var(--t-surface); }
  .lk-chip { text-align: left; background: var(--t-wash); }
  .goals :is(.lk-chip, .lk-btn)[aria-pressed='true'] { background: var(--w-ember); color: var(--w-on-ember); }
  .error { min-height: 1.2em; font-weight: 700; }
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  :is(.links, .small, .more) a, .copies { display: inline-flex; align-items: center; min-width: 48px; min-height: 48px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .share summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; cursor: pointer; }
  .share-agree { display: flex; align-items: flex-start; gap: 10px; }
  .shared-note { display: flex; flex-direction: column; gap: 6px; }
</style>
