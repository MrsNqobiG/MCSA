<script lang="ts">
  // L431 — Better Man → My goals (N91 My goals, N92 Set a goal + if-then step; Brotherhood Growth spec §3). Private and
  // encrypted on this phone, works offline, nothing sent. Done / Not today / Change the step; no run counts, no loss;
  // "days you showed up"; pause with one tap; the Sunday look-back. Help first. States: loading, empty, saving, saved,
  // a specific error; focus never falls to the page body when a button removes itself. Every change is made to the goal
  // as stored NOW (changeGoal), so another tab's answers are never undone (L431 review).
  // L433: a goal's words leave this phone ONLY when he explicitly shares it with his grootman. L436: the page also READS his
  // own share list (GET /api/goals/shares, no-store, sends nothing of his) when it opens and after a share or a stop.
  import { onMount, tick as settle } from 'svelte';
  import { onPrivateWipe } from '$lib/private-store.js';
  // L654: he logged out or deleted in another tab: never leave his words on this screen
  onMount(() => onPrivateWipe(() => { location.reload(); }));
  import { enhance } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import { THEMES, LOOK_BACK, NOT_BUILT_ON_PAGE, newGoal, ifThen, tick, changeStep, setPaused, daysShowedUp, dayOf, lookBackDue, recordLookBack } from '$lib/goals.js';
  import { loadGoals, addGoal, changeGoal, deleteGoal, addLookBack } from '$lib/goals-store.js';
  // L433: the ONE thing a goal can do off the phone — a man may opt to share ONE goal with his grootman to co-sign it.
  // Nothing else is ever sent. The share needs his explicit yes (the consent wording below); the server records it.
  import grootman from '../../../config/grootman.v0.json';

  type Goal = ReturnType<typeof newGoal>;
  type Row = { id: number; goal: Goal };
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let rows = $state<Row[]>([]);
  let unreadable = $state(0);
  let lastLookBack = $state<ReturnType<typeof recordLookBack> | null>(null);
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
  let lb = $state({ worked: '', next: '' });
  let lbError = $state('');
  // L433: the goals he has shared with his grootman come from the server (they survive a reload); sharing and stopping
  // are form actions below. `actionResult` carries the server's message after a share or a stop.
  // L436 (privacy): his shares are NOT in this page (the service worker keeps it); they are fetched after it opens from a
  // no-store API. Until they answer, or when they can't (no signal, timeout, server down), the share controls are hidden:
  // a goal that may already be shared is never offered "Share" again, and he is told plainly why.
  let { form: actionResult } = $props();
  type Share = { shareId: string; title: string; cosignedAt: string | null; tweak: string | null; current: boolean };
  // every state the share list can be in (L436 gate): what failed is named, never guessed — no signal, a server too slow,
  // a server that answered wrongly, or not signed in. Only 'ready' draws a shared note, a Stop or a Share.
  type ShareView = 'loading' | 'signed_out' | 'offline' | 'slow' | 'server' | 'ready';
  let shareView = $state<ShareView>('loading');
  let shares = $state<Share[]>([]);
  let hasGrootman = $state(false);
  let shareSeq = 0; // the newest read wins: an older answer arriving late is ignored
  /** title → his share of that goal (the server keeps ONE share per title, whatever the mentorship: L436 re-gate) */
  const sharedByTitle = $derived(new Map<string, Share>(shareView === 'ready' ? shares.map((sh) => [sh.title, sh]) : []));
  /** shares whose goal is not on this phone (deleted here, or a log-out wiped the phone): still listed, so he can stop them */
  const orphanShares = $derived(shareView === 'ready' && view !== 'loading' ? shares.filter((sh) => !rows.some((r) => r.goal.title === sh.title)) : []);
  const SHARE_FAIL: Partial<Record<ShareView, string>> = {
    offline: "Sorry, we couldn't check which goals you share with a grootman: there is no connection.",
    slow: "Sorry, we couldn't check which goals you share with a grootman: our server took too long to answer.",
    server: "Sorry, we couldn't check which goals you share with a grootman: our server isn't answering properly right now."
  };
  async function loadShares(): Promise<ShareView> {
    const n = ++shareSeq;
    shareView = 'loading';
    shares = [];
    const ctrl = new AbortController();
    let timedOut = false;
    const t = setTimeout(() => { timedOut = true; ctrl.abort(); }, 8000); // an explicit timeout on every network call (§4)
    let next: ShareView;
    let got: { shares: Share[]; hasGrootman: boolean } | null = null;
    try {
      const res = await fetch('/api/goals/shares', { cache: 'no-store', credentials: 'same-origin', signal: ctrl.signal });
      if (res.status === 401) next = 'signed_out';
      else {
        const body = res.ok ? await res.json().catch(() => null) : null;
        if (body?.ok && Array.isArray(body.shares)) { got = { shares: body.shares, hasGrootman: !!body.hasGrootman }; next = 'ready'; }
        else next = timedOut ? 'slow' : 'server'; // a body still arriving when the limit fired is "too slow", not "wrong"
      }
    } catch { next = timedOut ? 'slow' : 'offline'; }
    finally { clearTimeout(t); }
    if (n !== shareSeq) return next; // a newer read started: this answer is stale
    shares = got?.shares ?? [];
    hasGrootman = got?.hasGrootman ?? false;
    shareView = next;
    return next;
  }
  async function checkAgain() {
    await focusId('my-goals'); // the button he pressed goes while it checks: focus never falls to the page body
    await say('Checking which goals you share with a grootman…');
    const v = await loadShares();
    await say(v === 'ready' ? 'Checked. Your shared goals are up to date.' : v === 'signed_out' ? 'Sign in to see what you share.' : (SHARE_FAIL[v] ?? 'Still checking.'));
    await focusId('my-goals');
  }
  /** after a share or a stop: show the server's answer, re-read the shares (the load no longer carries them), and put focus
   *  on the goal (or the list) because the button he pressed has gone */
  /** L651 (gate 3): one share or stop at a time. A second tap while one is in flight is ignored, and he is told it is working. */
  let acting = $state(false);
  const SHARE_POST_LIMIT_MS = 15000; // L654 (gate 4): never a post that hangs forever behind a locked button
  const refreshAfter = (focus: string) => ({ cancel, controller }: { cancel: () => void; controller: AbortController }) => {
    if (acting) { cancel(); return; }
    acting = true;
    say('One moment…');
    // past the limit: stop waiting. SvelteKit calls nothing back for an aborted post, so this timer finishes the job: the
    // re-read below shows what is shared now, and he can try again.
    const limit = setTimeout(async () => {
      controller.abort();
      await say("Sorry, we got no answer in time, so we can't tell if that went through. The list below shows what is shared now.");
      await loadShares();
      acting = false;
      await focusId('my-goals');
    }, SHARE_POST_LIMIT_MS);
    return async ({ result, update }: { result: { type: string; data?: { message?: string } }; update: (o?: { reset?: boolean }) => Promise<void> }) => {
      clearTimeout(limit);
      try {
        await focusId('my-goals'); // the button he pressed may go while the list is re-read
        if (result.type === 'error') {
          // no answer we can read (no signal, a busy server's page): say only what is known, never "nothing changed" (it may
          // have gone through), and never the error page in place of his goals. The re-read below shows what is shared now.
          await say("Sorry, we got no answer, so we can't tell if that went through. The list below shows what is shared now.");
        } else {
          await update({ reset: false });
          await say(result.data?.message ?? '');
        }
        await loadShares();
        await focusId(document.getElementById(focus) ? focus : 'my-goals');
      } finally { acting = false; }
    };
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
      view = 'ready';
    } catch {
      view = 'unavailable';
    }
  }
  onMount(() => {
    load();
    loadShares();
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
    if (await write(() => deleteGoal(id), 'Goal deleted from this phone.', "Couldn't delete that goal. It is still here.")) {
      confirming = null;
      await focusId('my-goals');
    }
  }

  async function saveLookBack(e: SubmitEvent) {
    e.preventDefault();
    let rec: ReturnType<typeof recordLookBack>;
    try { rec = recordLookBack(lb); } catch (err) { lbError = (err as Error).message; await focusId('lb-error'); return; }
    lbError = '';
    if (await write(() => addLookBack(rec), 'Look-back saved on this phone.', "Couldn't save the look-back on this phone. Your words are still here.")) {
      lb = { worked: '', next: '' };
      await focusId('my-goals');
    }
  }
</script>

<svelte:head><title>My goals · Men's Conference SA</title></svelte:head>

<HelpLink />
<main class="goals">
  <h1>My goals</h1>
  <p class="lede">Private. Your goals stay on this phone, stored encrypted — nothing is sent, unless you choose to share one with your grootman. No points to keep up, nothing to lose.</p>

  <p class="status" role="status" aria-live="polite">{status}</p>

  {#if view === 'loading'}
    <p>Opening your goals on this phone…</p>
  {:else if view === 'unavailable'}
    <p>This browser won't let the app keep anything on the phone (private browsing can do this), so your goals can't open here. Nothing was sent anywhere.</p>
  {:else}
    {#if rows.length}<p class="showed"><b>{showedUp}</b> {showedUp === 1 ? 'day' : 'days'} you showed up</p>{/if}
    {#if unreadable}<p>{unreadable} {unreadable === 1 ? 'goal' : 'goals'} could not be opened on this phone.</p>{/if}

    {#if lookBackDue(lastLookBack) && rows.length}
      <form class="lookback" onsubmit={saveLookBack} aria-labelledby="lb-title">
        <h2 id="lb-title">Sunday look-back · 30 seconds</h2>
        <label for="lb-worked">{LOOK_BACK.questions[0]}</label>
        <input id="lb-worked" bind:value={lb.worked} aria-describedby="lb-error" />
        <label for="lb-next">{LOOK_BACK.questions[1]}</label>
        <input id="lb-next" bind:value={lb.next} aria-describedby="lb-error" />
        <p id="lb-error" class="error" tabindex="-1">{lbError}</p>
        <button type="submit" disabled={busy}>Save the look-back</button>
      </form>
    {:else if lastLookBack}
      <p class="small">Last look-back ({lastLookBack.day}):{#if lastLookBack.worked} worked: {lastLookBack.worked}.{/if}{#if lastLookBack.next} Next: {lastLookBack.next}.{/if}</p>
    {/if}

    <section aria-labelledby="my-goals">
      <h2 id="my-goals" tabindex="-1">Your goals</h2>
      {#if shareView === 'loading'}<p class="small share-check">Checking which goals you share with a grootman…</p>{/if}
      {#if SHARE_FAIL[shareView]}<p class="small share-check">{SHARE_FAIL[shareView]} Your goals on this phone are fine. <button type="button" onclick={checkAgain}>Check again</button></p>{/if}
      {#if shareView === 'signed_out'}<p class="small share-check"><a href="/signin">Sign in</a> to see or change what you share with a grootman.</p>{/if}
      {#if shareView === 'ready' && !hasGrootman && rows.length}<p class="small share-check">Sharing a goal needs a grootman, and you don't have one set up yet.</p>{/if}
      {#if rows.length === 0}
        <p>No goals yet. Pick one small thing you want to change, and the first tiny step towards it.</p>
      {:else}
        <ul>
          {#each rows as r (r.id)}
            {@const answered = r.goal.log.find((l) => l.day === today)}
            <li>
              <p class="meta">{theme(r.goal.theme)?.name}{#if r.goal.status === 'paused'} · paused{/if}</p>
              <h3 id="goal-{r.id}" tabindex="-1">{r.goal.title}</h3>
              <p class="step">{ifThen(r.goal.step)}</p>
              {#if r.goal.status === 'active'}
                <p class="today">{answered ? (answered.outcome === 'done' ? 'Today: done.' : 'Today: not today.') : 'Today: not answered yet.'}</p>
                <div class="row">
                  <button type="button" id="done-{r.id}" aria-describedby="goal-{r.id}" aria-pressed={answered?.outcome === 'done'} onclick={() => answer(r, 'done')}>Done today</button>
                  <button type="button" id="not_today-{r.id}" aria-describedby="goal-{r.id}" aria-pressed={answered?.outcome === 'not_today'} onclick={() => answer(r, 'not_today')}>Not today</button>
                </div>
              {/if}
              {#if editing === r.id}
                <form class="edit" aria-label="Change the step for: {r.goal.title}" onsubmit={(e) => saveEdit(e, r)}>
                  <label for="edit-when-{r.id}">When (a time or a place)</label>
                  <input id="edit-when-{r.id}" bind:value={edit.when} aria-describedby="edit-error-{r.id}" />
                  <label for="edit-will-{r.id}">I will (one tiny step)</label>
                  <input id="edit-will-{r.id}" bind:value={edit.will} aria-describedby="edit-error-{r.id}" />
                  <p id="edit-error-{r.id}" class="error" tabindex="-1">{editError}</p>
                  <button type="submit" disabled={busy}>Save the new step</button>
                  <button type="button" onclick={() => cancelEdit(r)}>Keep the old step</button>
                </form>
              {:else}
                <div class="row">
                  <button type="button" id="change-{r.id}" aria-describedby="goal-{r.id}" onclick={() => startEdit(r)}>Change the step</button>
                  <button type="button" id="pause-{r.id}" aria-describedby="goal-{r.id}" onclick={() => pauseToggle(r)}>{r.goal.status === 'active' ? 'Pause this goal' : 'Pick it up again'}</button>
                  {#if confirming === r.id}
                    <p id="confirm-q" tabindex="-1">Delete this goal and its days? It can't be brought back.{#if sharedByTitle.has(r.goal.title)} Deleting it here does not stop sharing it: the shared copy stays until you press Stop sharing.{:else if shareView !== 'ready'} We couldn't check whether it is shared: if you shared it, deleting it here does not stop sharing it.{/if}</p>
                    <button type="button" onclick={() => remove(r.id)}>Yes, delete this goal</button>
                    <button type="button" onclick={keep}>Keep it</button>
                  {:else}
                    <button type="button" id="delete-{r.id}" aria-label="Delete the goal: {r.goal.title}" onclick={() => ask(r.id)}>Delete</button>
                  {/if}
                </div>
              {/if}
              {#if sharedByTitle.has(r.goal.title)}
                {@const sh = sharedByTitle.get(r.goal.title)!}
                <div class="shared-note">
                  <p>{#if sh.current}Shared with your grootman.{#if sh.cosignedAt} He co-signed it.{/if}{:else}Shared with a grootman you no longer have. He can't see it now; the copy is kept until you stop sharing.{/if}</p>
                  {#if sh.tweak}<p class="share-tweak">He suggested: {sh.tweak}</p>{/if}
                  <form method="POST" action="?/stopShare" use:enhance={refreshAfter(`goal-${r.id}`)}>
                    <input type="hidden" name="shareId" value={sh.shareId} />
                    <button disabled={acting} class="share-stop" aria-describedby="goal-{r.id}">Stop sharing</button>
                  </form>
                </div>
              {/if}
              {#if r.goal.status === 'active' && shareView === 'ready' && hasGrootman && !sharedByTitle.has(r.goal.title)}
                <details class="share">
                  <summary aria-describedby="goal-{r.id}">Share with my grootman</summary>
                  <form method="POST" action="?/share" use:enhance={refreshAfter(`goal-${r.id}`)} class="share-form">
                    <p class="share-word">{grootman.consent.wording}</p>
                    <input type="hidden" name="title" value={r.goal.title} />
                    <input type="hidden" name="step" value={ifThen(r.goal.step)} />
                    <input type="hidden" name="days" value={daysShowedUp([r.goal])} />
                    <label class="share-agree"><input type="checkbox" name="consented" required /> {grootman.consent.yes}</label>
                    <button disabled={acting} class="share-go">Share this goal</button>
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
              <button type="button" class="chip" aria-pressed={form.title === s} onclick={() => (form.title = s)}>{s}</button>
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
        <button type="submit" class="primary" disabled={busy}>{busy ? 'Saving…' : 'Save my goal'}</button>
      </form>
    {:else}
      <button type="button" class="primary" onclick={openForm}>Set a goal</button>
    {/if}
  {/if}

  {#if orphanShares.length}
    <!-- L436 gate (POPIA s11(2)(b)): a share whose goal is not on this phone (deleted here, or wiped at log-out) can still be stopped -->
    <section aria-labelledby="orphan-shares">
      <!-- the heading says only what is known: with goals that could not be opened, a match may simply be unreadable -->
      <h2 id="orphan-shares" tabindex="-1">{view === 'ready' && !unreadable ? 'Shared goals not on this phone' : 'Goals you share with a grootman'}</h2>
      <ul>
        {#each orphanShares as sh (sh.shareId)}
          <li class="shared-note">
            <h3>{sh.title}</h3>
            <p>{#if sh.current}Shared with your grootman.{#if sh.cosignedAt} He co-signed it.{/if}{:else}Shared with a grootman you no longer have. He can't see it now; the copy is kept until you stop sharing.{/if}</p>
            {#if sh.tweak}<p class="share-tweak">He suggested: {sh.tweak}</p>{/if}
            <form method="POST" action="?/stopShare" use:enhance={refreshAfter('orphan-shares')}>
              <input type="hidden" name="shareId" value={sh.shareId} />
              <button disabled={acting} class="share-stop" aria-label="Stop sharing: {sh.title}">Stop sharing</button>
            </form>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <p class="small">{NOT_BUILT_ON_PAGE}</p>
  <p class="links"><a href="/">Back to the app</a> <a href="/journal">Journal</a> <a href="/tools">Tools</a></p>
</main>

<style>
  .goals { max-width: 560px; margin: 0 auto; padding: 12px 16px 32px; }
  h1 { font-size: 26px; margin: 8px 0; }
  h2 { font-size: 19px; margin: 24px 0 8px; }
  h3 { font-size: 18px; margin: 2px 0; }
  .lede, .small, .meta, .today { color: var(--muted); font-size: 15px; }
  .status { min-height: 1.4em; font-weight: 600; }
  .showed { font-size: 17px; }
  .step { font-size: 17px; overflow-wrap: anywhere; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 14px; }
  li { border-top: 1.5px solid var(--line); padding-top: 10px; overflow-wrap: anywhere; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0; align-items: center; }
  form { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  legend { font-weight: 700; margin-bottom: 6px; }
  label { font-weight: 600; }
  .radio { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 12px; border: 1.5px solid var(--line); border-radius: 3px; font-weight: 500; }
  input:not([type='radio']) { font: inherit; font-size: 17px; padding: 10px; min-height: 48px; box-sizing: border-box; width: 100%; border: 1.5px solid var(--line); border-radius: 3px; background: var(--white); color: var(--ink); }
  button { min-height: 48px; padding: 0 16px; font: inherit; font-weight: 600; border: 1.5px solid var(--ink); border-radius: 3px; background: var(--white); color: var(--ink); cursor: pointer; }
  button:disabled { cursor: wait; }
  button[aria-pressed='true'], .primary { background: var(--ink); color: var(--white); }
  .error { min-height: 1.2em; font-weight: 600; }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; }
  .links a, .small a { display: inline-flex; align-items: center; min-height: 48px; color: var(--ink); }
  .share { margin-top: 8px; }
  .share summary { min-height: 48px; display: flex; align-items: center; font-weight: 600; cursor: pointer; color: var(--ink); }
  .share-form { margin-top: 8px; border: 1.5px solid var(--line); border-radius: 3px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .share-word { font-size: 15px; line-height: 1.5; margin: 0; }
  .share-agree { display: flex; align-items: flex-start; gap: 10px; font-weight: 600; font-size: 15px; }
  .share-agree input { min-width: 24px; min-height: 24px; margin-top: 2px; }
  .share-go { background: var(--ink); color: var(--white); align-self: flex-start; }
  .shared-note { margin-top: 8px; color: var(--muted); }
  .shared-note p { margin: 2px 0; font-weight: 600; }
  .share-tweak { color: var(--ink); font-weight: 400 !important; }
  .share-stop { background: var(--white); color: var(--ink); min-height: 48px; margin-top: 6px; }
</style>
