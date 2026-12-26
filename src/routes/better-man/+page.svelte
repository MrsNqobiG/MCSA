<!-- N114 · Better Man home (five parts) [D] (Screens List §3; Δ180). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026.
     Five parts: My plans (N91) · Tools (BM-35) · Journal (N119) · Courses (L1) · Pros (BM-40) → "Your next tiny step" for each
     active Plan, with a Done tick → "Days you showed up" (no loss) → weekly look-back (N93) → "Stuck?".
     The Plans are his REAL goals, read and ticked on this phone through goals-store.js (encrypted; nothing is sent).
     No Man Power balance here (it lives only in Profile). No streaks. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PowerCutNote from '$lib/look/PowerCutNote.svelte';
  import { AREA_STORAGE_KEY, areaFromStorage } from '$lib/profile-settings.js';
  import { BETTER_MAN_PARTS, BETTER_MAN_SUBTITLE, BETTER_MAN_TITLE } from '$lib/better-man.js';
  import { tick, doneOn, daysShowedUp, ifThen, type Goal } from '$lib/goals.js';
  import { loadGoals, changeGoal } from '$lib/goals-store.js';
  import { BM01_SEEN_KEY } from '$lib/better-man-core.js';

  type Row = { id: number; goal: Goal };
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let rows = $state<Row[]>([]);
  let status = $state('');
  let busy = $state(false);

  const active = $derived(rows.filter((r) => r.goal.status === 'active'));
  const days = $derived(daysShowedUp(rows.map((r) => r.goal)));

  async function load() {
    try {
      rows = (await loadGoals()).goals;
      view = 'ready';
    } catch {
      view = 'unavailable';
    }
  }
  let area = $state('');
  let firstVisit = $state(false);
  onMount(() => {
    try { area = areaFromStorage(localStorage.getItem(AREA_STORAGE_KEY)); } catch { /* no private storage: no area, no note */ }
    try { firstVisit = localStorage.getItem(BM01_SEEN_KEY) !== '1'; } catch { firstVisit = false; }
    load();
  });

  async function done(r: Row) {
    if (busy) return;
    busy = true;
    try {
      await changeGoal(r.id, (g) => tick(g, 'done'));
      await load();
      status = `Done: ${r.goal.title}. Saved on this phone.`;
    } catch {
      status = "Couldn't save that tick on this phone. Nothing changed.";
    } finally { busy = false; }
  }
</script>

<svelte:head><title>{BETTER_MAN_TITLE} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="bm-home" data-screen-code="N114">
  <div class="top-row">
    <h1>{BETTER_MAN_TITLE}</h1>
    <a class="inline-link" href="/better-man/welcome">What is Better Man?</a>
  </div>
  <p class="lede">{BETTER_MAN_SUBTITLE}</p>
  {#if firstVisit}
    <p class="panel first"><a class="inline-link" href="/better-man/welcome">First time here? See what Better Man is</a></p>
  {/if}

  <nav class="parts" aria-label="Better Man">
    {#each BETTER_MAN_PARTS as part (part.id)}
      <a class="part" href={part.href} data-bm-part={part.id}>
        <strong>{part.title}</strong>
        <span>{part.summary}</span>
      </a>
    {/each}
  </nav>

  <section class="panel" aria-labelledby="steps-h">
    <h2 id="steps-h">Your next tiny step</h2>
    {#if view === 'loading'}
      <p class="meta">Opening your Plans on this phone…</p>
    {:else if view === 'unavailable'}
      <p class="meta">This browser won't let the app keep anything on the phone (private browsing can do this), so your Plans can't open here.</p>
    {:else if active.length === 0}
      <p class="meta">No active Plan yet. Start one small Plan, or turn a lesson into one.</p>
      <a class="lk-btn wide" href="/better-man/plans/new">Start a small Plan</a>
    {:else}
      <ul class="steps">
        {#each active as r (r.id)}
          {@const today = doneOn(r.goal, Date.now())}
          <li>
            <p class="plan-name">{r.goal.title}</p>
            <p class="meta">{ifThen(r.goal.step)}</p>
            <button type="button" class="lk-btn sm" aria-pressed={today} disabled={busy || today} onclick={() => done(r)}>
              {today ? 'Done today' : 'Done'}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    <p class="status" role="status" aria-live="polite">{status}</p>
    <a class="inline-link" href="/better-man/plans">See all my Plans</a>
  </section>

  {#if view === 'ready'}
    <section class="panel" aria-labelledby="days-h">
      <h2 id="days-h">Days you showed up</h2>
      <p class="body"><strong>{days} {days === 1 ? 'day' : 'days'}</strong>. Missing a day never takes any away.</p>
    </section>
  {/if}

  <section class="panel" aria-labelledby="more-h">
    <h2 id="more-h">Look back and go further</h2>
    <a class="inline-link" href="/better-man/lookback">Weekly look-back</a>
    <a class="inline-link" href="/better-man/challenges">Solo challenges</a>
  </section>

  <section class="panel" aria-labelledby="stuck-h">
    <h2 id="stuck-h">Stuck?</h2>
    <div class="row">
      <a class="lk-btn sm ghost" href="/?screen=rooms">Ask the brothers</a>
      <a class="lk-btn sm ghost" href="/better-man/courses">Find a lesson</a>
    </div>
  </section>

  <p class="meta">Your Plans and journal work offline: they live on this phone.</p>
  <!-- last, so nothing moves under his thumb when it comes in -->
  <PowerCutNote {area} />
</main>
</LookPage>

<style>
  .bm-home { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-row { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; }
  .parts { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }
  .part { min-height: 88px; padding: 14px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-decoration: none; display: flex; flex-direction: column; gap: 4px; }
  .part strong { font-size: calc(16px * var(--lk-a)); }
  .part span { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); line-height: 1.4; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .steps li { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .steps button { align-self: flex-start; }
  .plan-name { margin: 0; font-weight: 700; font-size: calc(15px * var(--lk-a)); overflow-wrap: anywhere; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .status { margin: 0; min-height: 1.2em; font-weight: 600; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .inline-link { min-height: 48px; display: inline-flex; align-items: center; gap: 6px; color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
</style>
