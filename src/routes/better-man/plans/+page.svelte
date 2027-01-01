<!-- Batch 12 part 2 · N91 My plans [D] (Screens List v1 §Better Man). Built by the Screens builder, 19 Dec 2026 (Gemini's
     reply for this batch was never downloaded). A Plan is one of his goals (Δ032 rename), encrypted on this phone by
     goals-store.js; the co-sign badge comes from what he chose to share with his co-signer (the layout's server load).
     Active Plans with their next tiny step, paused Plans (never "failed"), "days you showed up", New Plan.
     G112 (docs/design/fire-2026-12-25): open; each active Plan keeps its card (operator, 26 Dec). -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ifThen, daysShowedUp } from '$lib/goals.js';
  import { cosignState } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { WAITING, watchNews } from '$lib/plan-news';

  let data = $state(WAITING); // F54: asked for after the page opens, so the page opens with no signal
  onMount(() => watchNews((n) => (data = n)));
  const left = $derived(page.url.searchParams.has('left'));
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let rows = $state<PlanRow[]>([]);

  const active = $derived(rows.filter((r) => r.goal.status === 'active'));
  const paused = $derived(rows.filter((r) => r.goal.status === 'paused' && !r.goal.reached));
  const reached = $derived(rows.filter((r) => r.goal.reached));
  const showedUp = $derived(daysShowedUp(rows.map((r) => r.goal)));

  async function load() {
    view = 'loading';
    const r = await loadPlans();
    if (r.state === 'ready') { rows = r.rows; view = 'ready'; } else view = 'unavailable';
  }
  onMount(load);

  function badge(title: string): string {
    if (data.waiting || data.sharesFailed) return ''; // not known yet: never "Not co-signed" as a guess
    if (!data.signedIn) return 'Not co-signed';
    const s = cosignState({ title }, data.shares);
    if (s.state === 'cosigned') return 'Co-signed';
    if (s.state === 'tweak') return 'Your co-signer suggested a tweak';
    if (s.state === 'waiting') return 'Waiting for your co-signer';
    if (s.state === 'declined' || s.state === 'gone') return 'Your co-signer can\'t this time';
    return 'Not co-signed';
  }
</script>

<svelte:head><title>My plans · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plans lk-open" data-screen-code="N91">
  <h1>My plans</h1>
  <p class="lede">Small Plans, one tiny step at a time. They stay on this phone, encrypted. No points to keep up, nothing to lose.</p>

  {#if view === 'loading'}
    <p role="status" class="lk-wait">Loading your Plans…</p>
  {:else if view === 'unavailable'}
    <p role="alert"><StillClearing stores={['mcsa-goals']}>This phone's browser won't open its private storage, so your Plans can't load here.</StillClearing> <button type="button" class="lk-btn ghost sm" onclick={load}>Try again</button></p>
  {:else}
    {#if left}<p class="meta" role="alert">That Plan is deleted from this phone. If you had asked someone to co-sign it, his copy may still be there: look under Co-sign when you have signal.</p>{/if}
    {#if data.sharesFailed}<p class="meta" role="status">The co-sign news can't load right now. Your Plans are fine.</p>{/if}
    {#if rows.length === 0}
      <p class="empty">No Plans yet. Want a small one?</p>
    {:else}
      <p class="meta">Days you showed up: <strong>{showedUp}</strong></p>
    {/if}

    {#if active.length}
      <h2>Active</h2>
      <ul class="list">
        {#each active as r (r.id)}
          <li class="now">
            <a class="plan" href="/better-man/plans/{r.id}">
              <span class="title">{r.goal.title}</span>
              <span class="step">Next tiny step: {ifThen(r.goal.step)}</span>
              {#if r.goal.remind}<span class="badge">Reminder at {r.goal.remind.at}</span>{/if}
              {#if badge(r.goal.title)}<span class="badge">{badge(r.goal.title)}</span>{/if}
            </a>
          </li>
        {/each}
      </ul>
    {/if}

    {#if paused.length}
      <h2>Paused</h2>
      <p class="meta">Paused Plans wait for you. Nothing breaks.</p>
      <ul class="list">
        {#each paused as r (r.id)}
          <li class="open-row"><a class="plan" href="/better-man/plans/{r.id}"><span class="title">{r.goal.title}</span><span class="badge">Paused</span></a></li>
        {/each}
      </ul>
    {/if}
    {#if reached.length}
      <h2>Reached</h2>
      <ul class="list">
        {#each reached as r (r.id)}
          <li class="lk-card lk-pad"><a class="plan" href="/better-man/plans/{r.id}"><span class="title">{r.goal.title}</span><span class="badge">{r.goal.reached}</span></a></li>
        {/each}
      </ul>
    {/if}
  {/if}

  <nav class="acts" aria-label="Plans">
    <a class="lk-btn wide" href="/better-man/plans/new">New Plan</a>
    <a class="lk-btn ghost wide" href="/cosign">Plans to back</a>
    <a class="lk-btn ghost wide" href="/better-man/tasks/offer">Tasks offered to you</a>
  </nav>
</main>
</LookPage>

<style>
  .plans { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .plans > :not(.list) { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(32px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h2 { font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); margin: 8px 0 0; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .lede, .empty { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .list :is(.open-row, .now) { margin: 0 16px; }
  .plan { display: flex; flex-direction: column; gap: 6px; min-height: 48px; color: var(--t-text); text-decoration: none; }
  .title { font: 500 calc(27px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-ink); overflow-wrap: anywhere; }
  .step { font-size: calc(14px * var(--lk-a)); line-height: 1.45; overflow-wrap: anywhere; }
  .badge { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .now { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .open-row { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
</style>
