<!-- BM-10 · Plan done [P] (Screens List §3; Δ005, Δ123). Reviewed and rebuilt from Gemini batch 13, 19 Dec 2026.
     "You did it." with the Plan (read from his encrypted goals by ?plan=<id>) → Man Power line → "Next step?" → N92.
     Removed on review: the Plan title taken from the address bar, the "+10 Man Power" promise (Man Power is not connected)
     and links to a milestone card (N101) that does not exist. Sharing a win (MJ-17) is said as not built here. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { loadGoals } from '$lib/goals-store.js';

  let title = $state<string | null>(null);
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');

  onMount(async () => {
    const id = Number(page.url.searchParams.get('plan'));
    try {
      const { goals } = await loadGoals();
      title = goals.find((g) => g.id === id)?.goal.title ?? null;
      view = 'ready';
    } catch {
      view = 'unavailable';
    }
  });
</script>

<svelte:head><title>You did it · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plan-done" data-screen-code="BM-10">
  <section class="panel" aria-live="polite">
    <h1>You did it.</h1>
    {#if view === 'loading'}
      <p class="meta">Opening your Plan on this phone…</p>
    {:else if title}
      <p class="ptitle">{title}</p>
    {:else if view === 'unavailable'}
      <p class="meta">This browser won't let the app open your Plans here.</p>
    {/if}
    <p>Reaching a goal isn't recorded yet. This Plan stays in My plans until you pause it or delete it.</p>
    <p class="meta">A Plan you approved yourself doesn't earn Man Power. A step someone confirmed can, once Man Power is connected; it isn't yet.</p>
  </section>
  <div class="acts">
    <a class="lk-btn wide" href="/better-man/plans/new">Next step? Start another small Plan</a>
    <a class="lk-btn ghost wide" href="/better-man/plans">Back to My plans</a>
  </div>
  <p class="meta">Not built here yet: sharing a win with your crew, and the first-Plan milestone card.</p>
</main>
</LookPage>

<style>
  .plan-done { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { margin: 0; }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .ptitle { margin: 0; font-weight: 700; font-size: calc(18px * var(--lk-a)); overflow-wrap: anywhere; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
