<!-- Batch 12 part 2 · BM-31 Task offer (accept or decline) [D]. Built by the Screens builder, 19 Dec 2026. Who set it →
     the task (a fixed type + a short line) → the Man Power line → Accept · Not for me (same weight). Accept makes it an
     active Plan on this phone (goals-store.js); "Not for me" costs nothing. No server sends offers yet: a real build
     shows the empty state; only a demo build shows the synthetic offer, labelled. Never expires (Δ014).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { addGoal } from '$lib/goals-store.js';
  import { planFromOffer, PLANS_COPY } from '$lib/plans.js';

  let { data } = $props();
  const T = PLANS_COPY.taskOffer;
  const offer = T.demo;
  let mounted = $state(false);
  onMount(() => { mounted = true; });
  let answer = $state<'open' | 'declined'>('open');
  let busy = $state(false);
  let error = $state('');

  async function accept() {
    if (busy) return;
    busy = true; error = '';
    try { const id = await addGoal(planFromOffer(offer)); await goto(`/better-man/plans/${id}?started=1`); }
    catch { error = "This phone's private storage didn't save it. Try again."; }
    finally { busy = false; }
  }
</script>

<svelte:head><title>Task offer · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="to lk-open" data-screen-code="BM-31">
  <h1>Tasks offered to you</h1>
  {#if !data.demo}
    <p>{T.emptyLine}</p>
    <p class="meta">Pros and grootmen can't set tasks yet.</p>
  {:else}
    <p class="demo" role="note">Demo data: a synthetic offer, so you can see how it works.</p>
    {#if answer === 'declined'}
      <p class="said" role="status">Declined. Nothing lost.</p>
    {:else}
      <section class="open-row" aria-labelledby="to-task">
        <p class="lk-label">From your {offer.from}, @{offer.fromHandle}</p>
        <h2 id="to-task">{offer.type}</h2>
        <p>{offer.line}</p>
        <p class="meta">{T.manPowerLine}</p>
      </section>
      {#if error}<p class="said" role="alert">{error}</p>{/if}
      <div class="row">
        <button type="button" class="lk-btn" disabled={!mounted || busy} onclick={accept}>Accept</button>
        <button type="button" class="lk-btn" disabled={!mounted || busy} onclick={() => (answer = 'declined')}>Not for me</button>
      </div>
      <p class="meta">If you accept, it becomes one of your Plans on this phone. You can drop it any time.</p>
    {/if}
  {/if}
  <p><a class="back" href="/better-man/plans">Back to My plans</a></p>
</main>
</LookPage>

<style>
  .to { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 0 32px; }
  .to > * { margin-left: 16px; margin-right: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h2 { font: 500 calc(30px * var(--lk-a)) / 1.12 var(--lk-display); margin: 4px 0 8px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .demo { margin: 0; padding: 10px 12px; border: 1.5px dashed var(--t-line); border-radius: var(--lk-radius-btn); font-weight: 700; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .said { margin: 0; font-weight: 700; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row > * { flex: 1 1 120px; }
  .open-row { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
