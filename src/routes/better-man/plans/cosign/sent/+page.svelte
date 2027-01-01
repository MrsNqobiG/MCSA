<!-- BM-07 Co-sign request sent (his waiting view): waiting or seen → change co-signer, or cancel (the copy the other man has is
     deleted). Once answered, the page sends him on to BM-08. "Seen" is known only for a brother (F12), not for a grootman. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { planIdOf, cosignState } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { WAITING, watchNews } from '$lib/plan-news';

  let { form } = $props();
  let data = $state(WAITING); // F54: asked for after the page opens, so the page opens with no signal
  onMount(() => watchNews((n) => (data = n)));
  const id = $derived(planIdOf(page.url.searchParams.get('plan')));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let row = $state<PlanRow | null>(null);
  const cs = $derived(row ? cosignState(row.goal, data.shares) : { state: 'none' as const });

  onMount(async () => {
    if (id === null) { view = 'missing'; return; }
    const r = await loadPlans();
    if (r.state !== 'ready') { view = 'unavailable'; return; }
    row = r.rows.find((x) => x.id === id) ?? null;
    view = row ? 'ready' : 'missing';
  });
</script>

<svelte:head><title>Co-sign request · Men's Conference SA</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
<main class="sent" data-screen-code="BM-07">
  <h1>Co-sign request</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if !data.signedIn}
    <p>Sign in to see your co-sign requests. <a href="/signin">Sign in</a></p>
  {:else if data.waiting}
    <p role="status" class="lk-wait">Checking the co-sign news…<Slow /></p>
  {:else if data.sharesFailed}
    <p role="alert">The co-sign news can't load right now, so the request can't show. Your Plan carries on.</p>
  {:else if view === 'loading'}
    <p role="status" class="lk-wait">Loading…</p>
  {:else if view === 'unavailable'}
    <p role="alert"><StillClearing stores={['mcsa-goals']}>This phone's browser won't open its private storage, so the Plan can't load here.</StillClearing></p>
  {:else if view === 'missing' || !row}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else if cs.state === 'none'}
    <p>There's no co-sign request for this Plan.</p>
    <a class="lk-btn wide" href="/better-man/plans/cosign/choose?plan={row.id}">Ask someone to co-sign</a>
  {:else if cs.state === 'waiting'}
    <p class="lede">Sent to {cs.share.by ?? 'your grootman'}. Your Plan has already started.</p>
    <p class="status">Status: {cs.share.seen ? 'he has seen it' : 'waiting'}</p>
    <p class="meta">Plan: {row.goal.title}</p>
    <form method="POST" action="?/cancel&plan={row.id}&then=choose">
      <input type="hidden" name="shareId" value={cs.share.shareId} />
      <button type="submit" class="lk-btn ghost wide">Change co-signer</button>
    </form>
    <form method="POST" action="?/cancel&plan={row.id}">
      <input type="hidden" name="shareId" value={cs.share.shareId} />
      <button type="submit" class="lk-btn ghost wide">Cancel request</button>
    </form>
    <p class="meta">Both delete the copy he has. Your Plan carries on.</p>
  {:else}
    <p>There is an answer.</p>
    <a class="lk-btn wide" href="/better-man/plans/cosign/answer?plan={row.id}">See the answer</a>
  {/if}
  <a class="lk-btn ghost wide" href={id === null ? '/better-man/plans' : `/better-man/plans/${id}`}>Back to the Plan</a>
</main>
</LookPage>

<style>
  .sent { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  .lede { margin: 0; line-height: 1.5; font-weight: 600; overflow-wrap: anywhere; }
  .status { margin: 0; font-weight: 700; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); overflow-wrap: anywhere; }
  .err { margin: 0; font-weight: 700; }
</style>
