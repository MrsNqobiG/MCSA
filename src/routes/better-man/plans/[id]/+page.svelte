<!-- Batch 12 part 2 · BM-09 Plan detail and progress [D]. Built by the Screens builder, 19 Dec 2026. Goal, its step, Done /
     Not today / Change the step, days you showed up (no loss, no shaming), co-signer and what they see, guided journal
     (BM-30), Pause · Delete. Every change is made to the Plan as stored NOW (changeGoal), as /goals does, so another tab's
     ticks are never undone. Buttons wait for the page's code (they are never a form that could reload). -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import Slow from '$lib/look/Slow.svelte';
  import { onMount, tick as settle } from 'svelte';
  import { page } from '$app/state';
  import { goto, preloadCode } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import WeeklyAsk from '$lib/WeeklyAsk.svelte';
  import PlanReminder from '$lib/PlanReminder.svelte';
  import { THEMES, ifThen, tick, changeStep, setPaused, reach, setReminder, daysShowedUp, doneOn, MAX_WORDS } from '$lib/goals.js';
  import { changeGoal, loadPlanJournals, deletePlan } from '$lib/goals-store.js';
  import { cosignState, planIdOf, PLANS_COPY } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { planNews, WAITING, watchNews } from '$lib/plan-news';
  import { loadCopies, copiesOf, takeBackCopies } from '$lib/shares-client';
  import { signedInHint } from '$lib/offline-queue.js';

  import { winFrom } from '$lib/win-words';

  let data = $state(WAITING); // F54: asked for after the page opens, so the page opens with no signal
  onMount(() => watchNews((n) => (data = n)));
  const id = $derived(planIdOf(page.params.id));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let row = $state<PlanRow | null>(null);
  let journals = $state(0);
  let busy = $state(false);
  let said = $state('');
  let editing = $state(false);
  let edit = $state({ when: '', will: '' });
  let editError = $state('');
  let confirmDelete = $state(false);
  /** where he goes once it is deleted; set the moment the delete is done, so he is told before the next page's code has come */
  let gone = $state(''), deleted = $state(false);
  /** the next page's code is fetched while he reads the question: on a weak signal the move after "Yes" then waits for nothing */
  const askDelete = () => { confirmDelete = true; for (const to of ['/better-man/plans', '/cosign'] as const) void preloadCode(to).catch(() => {}); };
  const started = $derived(page.url.searchParams.get('started') === '1');

  const cs = $derived(row && data.signedIn ? cosignState(row.goal, data.shares) : { state: 'none' as const });
  const doneToday = $derived(row ? doneOn(row.goal, Date.now()) : false);

  async function load() {
    if (id === null) { view = 'missing'; return; }
    const r = await loadPlans();
    if (r.state !== 'ready') { view = 'unavailable'; return; }
    row = r.rows.find((x) => x.id === id) ?? null;
    if (!row) { view = 'missing'; return; }
    try { journals = (await loadPlanJournals(id)).length; } catch { journals = 0; }
    view = 'ready';
  }
  onMount(load);

  async function say(words: string) { said = ''; await settle(); said = words; }

  /** true once it is on the phone. `quiet`: the panel he is in says what went wrong, so it is said once */
  async function change(job: (g: PlanRow['goal']) => PlanRow['goal'], ok: string, quiet = false): Promise<boolean> {
    if (busy || id === null) return false;
    busy = true;
    try {
      await changeGoal(id, job);
      await load();
      await say(ok);
      return true;
    } catch (e) {
      await load();
      if (!quiet) await say((e as Error).message === 'gone' ? 'This Plan was deleted on this phone in another tab.' : (e as Error).message || 'That did not save. Try again.');
      return false;
    } finally { busy = false; }
  }

  let will = $state<HTMLInputElement>(), changer = $state<HTMLButtonElement>(), stuck = $state(false);
  async function startEdit() { if (!row) return; edit = { ...row.goal.step }; editError = ''; editing = true; await settle(); will?.focus(); }
  /** F48: '' when it is saved, or what to put right; the panel shows it beside the days and time */
  async function remind(r: { days: number[]; at: string } | null): Promise<string> {
    try { setReminder(row!.goal, r); } catch (e) { return (e as Error).message; }
    return (await change((g) => setReminder(g, r), r ? 'Reminder saved.' : 'Reminder off.', true)) ? '' : 'That did not save. Try again.';
  }
  /** F435: the number that ties this Plan to what is sent; kept with the Plan first */
  async function keepRef(): Promise<string | null> {
    if (row?.goal.ref) return row.goal.ref;
    const ref = crypto.randomUUID();
    try { await changeGoal(id!, (g) => ({ ...g, ref: g.ref ?? ref })); await load(); } catch { return null; }
    return row?.goal.ref ?? null;
  }
  async function reached() { if (await change((g) => reach(g), 'Goal reached.')) await goto(`/better-man/plans/done?plan=${id}`); }
  /** his own words, for him to change or leave: nothing is posted until he taps Post there */
  const shareWin = () => goto('/wins/new', { state: { winText: winFrom(row!.goal.title) } });
  async function saveEdit(e: SubmitEvent) {
    e.preventDefault();
    try { changeStep(row!.goal, edit); } catch (err) { editError = (err as Error).message; return; }
    editError = '';
    if (await change((g) => changeStep(g, edit), 'Step changed.', true)) await stopEdit(); else editError = 'That did not save. Your words are still here. Try again.';
  }
  async function stopEdit() { editing = false; await settle(); changer?.focus(); }

  async function remove() {
    if (busy || id === null) return;
    busy = true;
    const g = row!.goal;
    try {
      const all = await loadPlans(), others = all.state === 'ready' ? all.rows.filter((r) => r.id !== id).map((r) => r.goal) : [];
      await deletePlan(id);
      deleted = true; await settle(); document.getElementById('bm09-gone')?.focus(); // told now, whatever the copies and the next page take
      let left = false; // the copies other men have go too
      let unknown = false; // no answer at all (no signal): the page that lists his copies would not open either
      // F131: asked every time, also when this page thinks he is signed out (it may be wrong, or late)
      const c = await loadCopies();
      if (c.state === 'signed_out') left = !!(await signedInHint().catch(() => null)); // on a phone where no man ever signed in there is no copy to speak of
      else { unknown = c.state === 'error'; left = c.state !== 'ok' || !(await takeBackCopies(copiesOf(g, others, c))); }
      gone = unknown ? '/better-man/plans?left=1' : left ? '/cosign?left=1' : '/better-man/plans';
      await goto(gone);
    }
    catch { if (deleted) gone = '/better-man/plans?left=1'; else await say('That did not delete. Try again.'); }
    finally { busy = false; }
  }
</script>

<svelte:head><title>Plan · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plan lk-open" data-screen-code="BM-09">
  <p class="sr" role="status" aria-live="polite">{said}</p>
  {#if view === 'loading'}
    <h1>Plan</h1><p role="status" class="lk-wait">Loading…</p>
  {:else if view === 'unavailable'}
    <h1>Plan</h1><p role="alert"><StillClearing stores={['mcsa-goals']}>This phone's browser won't open its private storage, so the Plan can't load here.</StillClearing> <button type="button" class="lk-btn ghost sm" onclick={load}>Try again</button></p>
  {:else if deleted}
    <!-- F68: the Plan is gone from this phone already. He is told now; the list opens when its code is here (Safari in CI: 5 s on the deleted Plan, no word). -->
    <h1 id="bm09-gone" tabindex="-1">Plan deleted</h1>
    <p role="status">It is off this phone. {gone ? 'Taking you to your Plans…' : 'Taking back any copy you shared…'}</p>
    {#if gone}<a class="lk-btn ghost wide" href={gone} data-sveltekit-reload>Go to my Plans</a>{/if}
  {:else if view === 'missing' || !row}
    <h1>Plan not found</h1><p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else}
    {@const g = row.goal}
    <p class="lk-label">{THEMES.find((t) => t.id === g.theme)?.name ?? ''}</p>
    <h1>{g.title}</h1>
    {#if started}<p class="note">Your Plan has started.</p>{/if}
    {#if said}<p class="note" aria-hidden="true">{said}</p>{/if}

    <section class="now" aria-labelledby="bm09-step">
      <h2 id="bm09-step">Next tiny step</h2>
      <p class="step">{ifThen(g.step)}</p>
      {#if g.status === 'paused'}
        <p class="meta">{g.reached ? `You reached this goal on ${g.reached}.` : 'Paused. Nothing breaks.'}</p>
        <button type="button" class="lk-btn wide" disabled={busy} onclick={() => change((x) => setPaused(x, false), 'Picked up again.')}>Pick it up again</button>
      {:else}
        {#if doneToday}<p class="meta">Done today. Respect.</p>{/if}
        <div class="row">
          <button type="button" class="lk-btn" disabled={busy} onclick={() => change((x) => tick(x, 'done'), 'Marked done for today.')}>Done</button>
          <button type="button" class="lk-btn ghost" disabled={busy} onclick={() => change((x) => tick(x, 'not_today'), 'Not today. That is fine.')}>Not today</button>
        </div>
        {#if editing}
          <form class="edit" onsubmit={saveEdit} novalidate>
            <label for="bm09-when">When…</label>
            <input id="bm09-when" maxlength={MAX_WORDS} bind:value={edit.when} />
            <label for="bm09-will">I will…</label>
            <input id="bm09-will" maxlength={MAX_WORDS} bind:this={will} bind:value={edit.will} />
            {#if editError}<p class="err" role="alert">{editError}</p>{/if}
            <div class="row">
              <button type="submit" class="lk-btn" disabled={busy}>Save the step</button>
              <button type="button" class="lk-btn ghost" onclick={stopEdit}>Cancel</button>
            </div>
          </form>
        {:else}
          <button type="button" class="lk-btn ghost wide" bind:this={changer} aria-disabled={busy} onclick={startEdit}>Change the step</button>
        {/if}
        <HeavyOffer text={editing ? `${edit.when}\n${edit.will}` : ''} verb={null}/>
      {/if}
      <p class="meta">Days you showed up on this Plan: {daysShowedUp([g])}</p>
      {#if g.status === 'active'}
        <button type="button" class="lk-btn ghost wide" aria-expanded={stuck} aria-controls="bm09-stuck" onclick={() => (stuck = !stuck)}>Stuck?</button>
        <div id="bm09-stuck" hidden={!stuck}>
          <p class="meta">It happens. Pick what helps. None of these shares your Plan.</p>
          <ul class="ways">
            <li><button type="button" class="lk-btn ghost wide" disabled={busy || editing} onclick={startEdit}>Make the step smaller</button></li>
            <li><a class="lk-btn ghost wide" href="/tools">Try a short tool</a></li>
            <li><a class="lk-btn ghost wide" href="/crews">Ask my crew</a></li>
            <li><a class="lk-btn ghost wide" href="/?screen=experts" data-sveltekit-reload>Talk to a professional</a></li>
          </ul>
        </div>
      {/if}
    </section>

    {#if g.status === 'active'}<PlanReminder remind={g.remind} {busy} save={remind} />{/if}

    <section aria-labelledby="bm09-cosign">
      <h2 id="bm09-cosign">Co-signer</h2>
      {#if !data.signedIn}
        <p>Sign in to ask someone to co-sign. Your Plan works without one.</p>
      {:else if data.waiting}
        <p role="status">Checking the co-sign news…<Slow /></p>
      {:else if data.sharesFailed}
        <p role="status">The co-sign news can't load right now.</p>
      {:else if cs.state === 'none'}
        <p>Nobody co-signs this Plan. That's fine; it carries on either way.</p>
        <a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={row.id}">Add a co-signer</a>
      {:else if cs.state === 'waiting'}
        <p>Waiting for {cs.share.by ?? 'your grootman'}. Your Plan has already started.</p>
        <a class="lk-btn ghost wide" href="/better-man/plans/cosign/sent?plan={row.id}">See the request</a>
      {:else if cs.state === 'declined' || cs.state === 'gone'}
        <p>Your co-signer can't this time. Your Plan carries on.</p>
        <a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={row.id}">Pick someone else</a>
      {:else}
        <p>{cs.state === 'cosigned' ? 'Co-signed. Respect.' : 'Your co-signer suggested a tweak.'}</p>
        <a class="lk-btn ghost wide" href="/better-man/plans/cosign/answer?plan={row.id}">See the answer</a>
      {/if}
      <p class="meta">{PLANS_COPY.cosign.whatTheySee}</p>
    </section>

    <WeeklyAsk news={data} plan={g} days={daysShowedUp([g])} {keepRef} again={async () => { data = await planNews(); }} />

    <section aria-labelledby="bm09-journal">
      <h2 id="bm09-journal">Guided journal</h2>
      <p class="meta">{journals === 0 ? 'No entries yet.' : `${journals} ${journals === 1 ? 'entry' : 'entries'}, private on this phone.`}</p>
      <a class="lk-btn ghost wide" href="/better-man/plans/{row.id}/journal">Open the guided journal</a>
    </section>

    <section class="manage" aria-label="Manage this Plan">
      {#if !g.reached}<button type="button" class="lk-btn ghost wide" disabled={busy} onclick={reached}>I reached this goal</button>{/if}
      {#if daysShowedUp([g])}<button type="button" class="lk-btn ghost wide" onclick={shareWin}>Share this as a win</button>{/if}
      {#if g.status === 'active'}
        <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => change((x) => setPaused(x, true), 'Paused. Nothing breaks.')}>Pause</button>
      {/if}
      {#if confirmDelete}
        <p role="alert">Delete this Plan and its journal from this phone?{!data.signedIn && !data.waiting ? ' We can\'t see now whether you shared it. If you did, your grootman or the crew brother you shared it with keeps his copy until you sign in and take it back under Plans to back.' : data.waiting || data.sharesFailed ? ' If you shared a copy, we try to take it back too, and tell you if that did not work.' : cs.state === 'none' ? '' : ' The copy you shared goes too.'} This can't be undone.</p>
        <div class="row">
          <button type="button" class="lk-btn" disabled={busy} onclick={remove}>Yes, delete it</button>
          <button type="button" class="lk-btn ghost" onclick={() => (confirmDelete = false)}>Keep it</button>
        </div>
      {:else}
        <button type="button" class="lk-btn ghost wide" onclick={askDelete}>Delete</button>
      {/if}
    </section>
  {/if}
  <p><a class="back" href="/better-man/plans">Back to My plans</a></p>
</main>
</LookPage>

<style>
  .plan { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .plan > * { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; overflow-wrap: anywhere; }
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0 0 8px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .step { margin: 0 0 16px; font: 500 calc(28px * var(--lk-a)) / 1.2 var(--lk-display); color: var(--t-ink); overflow-wrap: anywhere; }
  .note { margin: 0; font-weight: 700; }
  .meta { margin: 8px 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .ways { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
  .row > * { flex: 1 1 120px; }
  .edit { display: flex; flex-direction: column; gap: 8px; }
  .edit label { font-weight: 700; }
  .edit input { min-height: 48px; padding: 0 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; }
  .manage { display: flex; flex-direction: column; gap: 8px; }
  .err { margin: 0; font-weight: 700; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .now { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .open-row { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
  .plan > :not(.lk-card) { margin-left: 16px; margin-right: 16px; }
</style>
