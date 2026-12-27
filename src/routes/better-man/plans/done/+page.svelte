<!-- BM-10 · Plan done [P] (Screens List §3; Δ005, Δ061). L1129: he says he reached it and his phone keeps that; if a crew brother co-signed, he
     may let him know, and see what that man answers (BM-32). Telling is always his own separate tap. No Man Power is promised: it isn't connected.
     G112 (docs/design/fire-2026-12-25): open, without cards. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { invalidateAll } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { changeGoal } from '$lib/goals-store.js';
  import { finish } from '$lib/goals.js';
  import { planIdOf, cosignState } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { send } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';

  let { data } = $props();
  const id = $derived(planIdOf(page.url.searchParams.get('plan')));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading'), row = $state<PlanRow | null>(null);
  let busy = $state(false), error = $state('');
  const cs = $derived(row ? cosignState(row.goal, data.shares) : { state: 'none' as const });
  const by = $derived(cs.state === 'cosigned' && cs.share.brother ? cs.share.by : null);
  const word = $derived(cs.state === 'none' ? null : cs.share.done);

  async function load() {
    const r = await loadPlans();
    row = r.state === 'ready' ? (r.rows.find((x) => x.id === id) ?? null) : null;
    view = r.state !== 'ready' ? 'unavailable' : row ? 'ready' : 'missing';
  }
  onMount(load);
  const look = async (at: string) => { await tick(); document.getElementById(at)?.focus(); };
  async function done() {
    if (busy || id === null) return;
    busy = true; error = '';
    try { await changeGoal(id, (g) => finish(g)); await load(); void look('bm10'); } catch { error = "Your phone didn't save that. Try again."; }
    busy = false;
  }
  async function tell() {
    if (busy || cs.state === 'none') return;
    busy = true; error = '';
    const r = await send(fetch, 'POST', `/api/cosign/${cs.share.shareId}`, { done: true });
    if (r.ok) { await invalidateAll(); void look('bm10-word'); } else error = whyNot(`${by} was not told.`, r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Finished a Plan · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plan-done lk-open" data-screen-code="BM-10">
  <h1 id="bm10" tabindex="-1">{row?.goal.finished ? 'You did it.' : 'Finished a Plan?'}</h1>
  {#if view === 'loading'}<p class="meta" role="status">Opening your Plan on this phone…</p>
  {:else if view === 'unavailable'}<p class="meta" role="alert"><StillClearing stores={['mcsa-goals']}>This browser won't let the app open your Plans here.</StillClearing></p>
  {:else if !row}<p>Open the Plan in My plans, then tap "I reached this goal".</p>
  {:else}
    <p class="ptitle">{row.goal.title}</p>
    {#if !row.goal.finished}
      <p>Your phone keeps it with your finished Plans. You can pick it up again any time.</p>
      <button type="button" class="lk-btn wide" aria-disabled={busy} onclick={done}>I finished this Plan</button>
    {:else if by}
      <section aria-labelledby="bm10-word">
        <h2 id="bm10-word" tabindex="-1">{word === 'confirmed' ? `${by} confirmed it. Respect.` : word === 'told' ? `${by} knows. Waiting for his answer.` : word === 'not_yet' ? `${by} says not yet.` : `Let ${by} know?`}</h2>
        {#if word === 'not_yet'}<p>Have a word with him. When it's done, you can let him know again.</p>{/if}
        {#if !word}<p>He co-signed this Plan. He'll see that you finished it, and nothing else.</p>{/if}
        {#if !word || word === 'not_yet'}<button type="button" class="lk-btn wide" aria-disabled={busy} onclick={tell}>Let him know</button>{/if}
      </section>
    {/if}
    {#if error}<p class="err" role="alert">{error}</p>{/if}
  {/if}
  <div class="acts">
    {#if row}<a class="lk-btn ghost wide" href="/better-man/plans/{row.id}">Back to the Plan</a>{/if}
    <a class="lk-btn ghost wide" href="/better-man/plans/new">Start another small Plan</a>
    <a class="lk-btn ghost wide" href="/better-man/plans">My plans</a>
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
</style>
