<!-- Batch 12 part 2 · BM-07 Co-sign request sent (his waiting view) [P]. Built by the Screens builder, 19 Dec 2026.
     "Sent to your grootman. Your Plan has already started." → Waiting → Cancel request (the existing stop-sharing; the
     server copy is deleted and the withdrawal recorded). "Seen" and "Change co-signer" are not built (only a grootman
     can co-sign today). Once answered, the page sends him on to BM-08. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { planIdOf, cosignState } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';

  let { data, form } = $props();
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
<LookPage>
<main class="sent" data-screen-code="BM-07">
  <h1>Co-sign request</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if !data.signedIn}
    <p>Sign in to see your co-sign requests. <a href="/signin">Sign in</a></p>
  {:else if data.sharesFailed}
    <p role="alert">No connection to the server right now, so the request can't load. Your Plan carries on.</p>
  {:else if view === 'loading'}
    <p role="status">Loading…</p>
  {:else if view === 'unavailable'}
    <p role="alert">This phone's browser won't open its private storage, so the Plan can't load here.</p>
  {:else if view === 'missing' || !row}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else if cs.state === 'none'}
    <p>There's no co-sign request for this Plan.</p>
    <a class="lk-btn wide" href="/better-man/plans/cosign/choose?plan={row.id}">Ask someone to co-sign</a>
  {:else if cs.state === 'waiting'}
    <p class="lede">Sent to your grootman{data.grootman ? `, @${data.grootman}` : ''}. Your Plan has already started.</p>
    <p class="status">Status: waiting</p>
    <p class="meta">Plan: {row.goal.title}</p>
    <form method="POST" action="?/cancel&plan={row.id}">
      <input type="hidden" name="shareId" value={cs.share.shareId} />
      <button type="submit" class="lk-btn ghost wide">Cancel request</button>
    </form>
    <p class="meta">Cancelling deletes the copy your grootman has. Your Plan carries on. Seeing whether he has opened it, and changing your co-signer, are not built yet.</p>
  {:else}
    <p>Your grootman has answered.</p>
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
