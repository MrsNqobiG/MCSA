<!-- BM-10 · Plan done [P] (Screens List §3; Δ005, Δ123). Reviewed and rebuilt from Gemini batch 13, 19 Dec 2026.
     F418: "You did it." only for a goal his phone says he reached (?plan=<id>, reach() in goals.js); share it as a win
     (nothing is posted for him), start another Plan, his milestones. No Man Power for a goal he ticks off himself. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { loadGoals } from '$lib/goals-store.js';
  import { daysShowedUp } from '$lib/goals.js';
  import { winFrom } from '$lib/win-words';

  type Goal = import('$lib/goals.js').Goal;

  let goal = $state<Goal | null>(null);
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');

  /** nothing is posted: his goal is filled in for him to change */
  const share = () => goto('/wins/new', { state: { winText: winFrom(goal!.title) } });

  onMount(async () => {
    const id = Number(page.url.searchParams.get('plan'));
    try {
      const { goals } = await loadGoals();
      goal = goals.find((g) => g.id === id)?.goal ?? null;
      view = 'ready';
    } catch {
      view = 'unavailable';
    }
  });
</script>

<svelte:head><title>You did it · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plan-done lk-open" data-screen-code="BM-10">
  {#if view === 'loading'}
    <h1>Your goal</h1>
    <p role="status">Opening your Plan on this phone…</p>
  {:else if view === 'unavailable'}
    <h1>Your goal</h1>
    <p role="alert"><StillClearing stores={['mcsa-goals']}>This phone's browser won't open its private storage, so your Plan can't load here.</StillClearing></p>
  {:else if goal?.reached}
    <section class="panel" role="status">
      <h1>You did it.</h1>
      <p class="ptitle">{goal.title}</p>
      <p class="meta">Reached on {goal.reached}. Days you showed up: {daysShowedUp([goal])}. Kept on this phone, for you.</p>
    </section>
  {:else}
    <h1>Reached a goal?</h1>
    <p>Open its Plan and tap "I reached this goal".</p>
  {/if}
  <p class="meta">A goal you tick off yourself earns no Man Power. A step your brother or grootman confirms can.</p>
  <div class="acts">
    {#if goal?.reached}<button type="button" class="lk-btn wide" onclick={share}>Share it as a win</button>{/if}
    <a class="lk-btn ghost wide" href="/better-man/plans/new">Start another small Plan</a>
    <a class="lk-btn ghost wide" href="/better-man/plans">My plans</a>
    <a class="lk-btn ghost wide" href="/milestones">My milestones</a>
  </div>
</main>
</LookPage>

<style>
  .plan-done { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, p { margin: 0; }
  section { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); overflow-wrap: anywhere; }
  .ptitle { font: 500 calc(34px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-ink); overflow-wrap: anywhere; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .err { font-weight: 700; }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
</style>
