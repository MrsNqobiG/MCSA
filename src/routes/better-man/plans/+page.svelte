<!-- Batch 12 part 2 · N91 My plans [D] (Screens List v1 §Better Man). Built by the Screens builder, 19 Dec 2026 (Gemini's
     reply for this batch was never downloaded). A Plan is one of his goals (Δ032 rename), encrypted on this phone by
     goals-store.js; the co-sign badge comes from what he chose to share with his grootman (the layout's server load).
     Active Plans with their next tiny step, paused Plans (never "failed"), "days you showed up", New Plan. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ifThen, daysShowedUp } from '$lib/goals.js';
  import { cosignState } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { takeBackCopies } from '$lib/shares-client';
  import { invalidateAll } from '$app/navigation';
  import { page } from '$app/state';

  let { data } = $props();
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let rows = $state<PlanRow[]>([]);

  const active = $derived(rows.filter((r) => r.goal.status === 'active'));
  const paused = $derived(rows.filter((r) => r.goal.status === 'paused'));
  const showedUp = $derived(daysShowedUp(rows.map((r) => r.goal)));

  async function load() {
    view = 'loading';
    const r = await loadPlans();
    if (r.state === 'ready') { rows = r.rows; view = 'ready'; } else view = 'unavailable';
  }
  onMount(load);

  // G70: a copy his grootman has of a Plan that is not on this phone (deleted here, or kept on another phone)
  const loose = $derived(view === 'ready' ? data.shares.filter((s) => !rows.some((r) => r.goal.title === s.title)) : []);
  let taking = $state(''), took = $state('');
  async function takeBack(id: string) {
    if (taking) return;
    taking = id; took = '';
    const gone = await takeBackCopies([id]);
    if (gone) await invalidateAll();
    taking = '';
    took = gone ? 'Your grootman no longer has that copy.' : "That copy isn't deleted yet. Check your signal and try again.";
  }

  function badge(title: string): string {
    if (!data.signedIn) return 'Not co-signed';
    const s = cosignState({ title }, data.shares);
    if (s.state === 'cosigned') return 'Co-signed';
    if (s.state === 'tweak') return 'Your co-signer suggested a tweak';
    if (s.state === 'waiting') return 'Waiting for your co-signer';
    return 'Not co-signed';
  }
</script>

<svelte:head><title>My plans · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plans" data-screen-code="N91">
  <h1>My plans</h1>
  <p class="lede">Small Plans, one tiny step at a time. They stay on this phone, encrypted. No points to keep up, nothing to lose.</p>

  {#if view === 'loading'}
    <p role="status">Loading your Plans…</p>
  {:else if view === 'unavailable'}
    <p role="alert">This phone's browser won't open its private storage, so your Plans can't load here. <button type="button" class="lk-btn ghost sm" onclick={load}>Try again</button></p>
  {:else}
    {#if data.sharesFailed}<p class="meta" role="status">The co-sign news can't load right now. Your Plans are fine.</p>{/if}
    {#if page.url.searchParams.get('left') === '1' && (data.sharesFailed || loose.length)}
      <p role="status">Your Plan is deleted from this phone. If you shared it, your grootman may still have a copy.</p>
    {/if}
    {#if loose.length}
      <section class="lk-card lk-pad" aria-labelledby="loose-h">
        <h2 id="loose-h">Copies your grootman still has</h2>
        <p class="meta">These Plans aren't on this phone.</p>
        <ul class="list">
          {#each loose as s (s.shareId)}
            <li><p class="title">{s.title}</p><button type="button" class="lk-btn ghost wide" aria-label="Delete his copy of {s.title}" disabled={taking !== ''} onclick={() => takeBack(s.shareId)}>{taking === s.shareId ? 'Deleting…' : 'Delete his copy'}</button></li>
          {/each}
        </ul>
      </section>
    {/if}
    <p role="status">{took}</p>
    {#if rows.length === 0}
      <p class="empty">No Plans yet. Want a small one?</p>
    {:else}
      <p class="meta">Days you showed up: <strong>{showedUp}</strong></p>
    {/if}

    {#if active.length}
      <h2>Active</h2>
      <ul class="list">
        {#each active as r (r.id)}
          <li class="lk-card lk-pad">
            <a class="plan" href="/better-man/plans/{r.id}">
              <span class="title">{r.goal.title}</span>
              <span class="step">Next tiny step: {ifThen(r.goal.step)}</span>
              <span class="badge">{badge(r.goal.title)}</span>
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
          <li class="lk-card lk-pad"><a class="plan" href="/better-man/plans/{r.id}"><span class="title">{r.goal.title}</span><span class="badge">Paused</span></a></li>
        {/each}
      </ul>
    {/if}
  {/if}

  <nav class="acts" aria-label="Plans">
    <a class="lk-btn wide" href="/better-man/plans/new">New Plan</a>
    <a class="lk-btn ghost wide" href="/better-man/tasks/offer">Tasks offered to you</a>
  </nav>
  <p class="meta">Done Plans and the challenge library are not on this page yet.</p>
</main>
</LookPage>

<style>
  .plans { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .plans > :not(.list) { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(32px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h2 { font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); margin: 8px 0 0; }
  .lede, .empty { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .list .lk-card { margin: 0 16px; }
  .plan { display: flex; flex-direction: column; gap: 6px; min-height: 48px; color: var(--t-text); text-decoration: none; }
  .title { font-weight: 700; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .step { font-size: calc(14px * var(--lk-a)); line-height: 1.45; overflow-wrap: anywhere; }
  .badge { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
