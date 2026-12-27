<!-- BM-08 Co-sign answer (his view): co-signed / a suggested line with Use it · Keep mine / he can't this time / no answer yet.
     The Plan carries on whatever the answer. "Use it" changes only his step's "I will" part, on this phone, when he taps it. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { changeGoal } from '$lib/goals-store.js';
  import { ifThen } from '$lib/goals.js';
  import { planIdOf, cosignState, useTweak, stillAsked, PLANS_COPY } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';

  let { data } = $props();
  let report = $state(false);
  const id = $derived(planIdOf(page.url.searchParams.get('plan')));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let row = $state<PlanRow | null>(null);
  let busy = $state(false);
  let error = $state('');
  const cs = $derived(row ? cosignState(row.goal, data.shares) : { state: 'none' as const });
  const who = $derived(cs.state === 'none' || cs.state === 'unknown' ? '' : (cs.share.by ?? (cs.share.brother ? 'A brother' : 'Your grootman')));

  onMount(async () => {
    if (id === null) { view = 'missing'; return; }
    const r = await loadPlans();
    if (r.state !== 'ready') { view = 'unavailable'; return; }
    row = r.rows.find((x) => x.id === id) ?? null;
    view = row ? 'ready' : 'missing';
  });

  async function useIt(tweak: string) {
    if (busy || id === null) return;
    busy = true; error = '';
    try { await changeGoal(id, (g) => useTweak(g, tweak)); await goto(`/better-man/plans/${id}`); }
    catch (e) { error = (e as Error).message === 'gone' ? 'This Plan was deleted on this phone.' : (e as Error).message || 'That did not save. Try again.'; }
    finally { busy = false; }
  }
</script>

<svelte:head><title>Co-sign answer · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="ans" data-screen-code="BM-08">
  <h1>Co-sign answer</h1>
  {#if error}<p class="err" role="alert">{error}</p>{/if}
  {#if !data.signedIn}
    <p>Sign in to see your co-sign answers. <a href="/signin">Sign in</a></p>
  {:else if data.sharesFailed}
    <p role="alert">No connection to the server right now, so the answer can't load. Your Plan carries on.</p>
  {:else if view === 'loading'}
    <p role="status">Loading…</p>
  {:else if view === 'unavailable'}
    <p role="alert">This phone's browser won't open its private storage, so the Plan can't load here.</p>
  {:else if view === 'missing' || !row}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else if cs.state === 'cosigned'}
    <p class="big">Co-signed by {who}. Respect.</p>
    {#if cs.share.tweakLost}<p class="meta">He also suggested something, but it could not be opened. The fault is on our side.</p>{:else if cs.share.tweak}<p class="meta">He also suggested: {cs.share.tweak}</p>{/if}<!-- ⟦COPY-UNREVIEWED⟧ -->
  {:else if cs.state === 'tweak' && cs.share.tweakLost}
    <p class="big">{who} suggested something, but it could not be opened. The fault is on our side. Your step stays as it is. You can ask him what he wrote.</p><!-- ⟦COPY-UNREVIEWED⟧ -->
  {:else if cs.state === 'tweak'}
    <p class="big">{who} suggests:</p>
    <blockquote>{cs.share.tweak}</blockquote>
    <p class="meta">Your step now: {ifThen(row.goal.step)}</p>
    <div class="row">
      <button type="button" class="lk-btn" disabled={busy} onclick={() => cs.state === 'tweak' && useIt(cs.share.tweak ?? '')}>Use it</button>
      <a class="lk-btn ghost" href="/better-man/plans/{row.id}">Keep mine</a>
    </div>
  {:else if cs.state === 'declined' || cs.state === 'gone'}
    <p class="big">{cs.state === 'gone' ? PLANS_COPY.cosign.goneNote : `${who} can't co-sign this one. Your Plan carries on.`}</p>
    <a class="lk-btn wide" href="/better-man/plans/cosign/choose?plan={row.id}">Pick someone else</a>
  {:else if cs.state === 'waiting'}
    <p>No answer yet. Your Plan has already started.</p>
    <a class="lk-btn ghost wide" href="/better-man/plans/cosign/sent?plan={row.id}">See the request</a>
  {:else}
    <p>{#if cs.state === 'unknown'}One copy you shared could not be read, so we can't say if it is this Plan. The fault is on our side. <a href="/cosign">See your copies</a>{:else}There's no co-sign request for this Plan.{/if}</p>
    <a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={row.id}">Ask someone to co-sign</a>
  {/if}
  {#if row && cs.state !== 'none' && cs.state !== 'unknown' && cs.state !== 'waiting'}
    {#if cs.state === 'tweak' && !stillAsked(cs)}<a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={row.id}">Pick someone else</a>{/if}
    <form method="POST" action="/better-man/plans/cosign/sent?/cancel&plan={row.id}">
      <input type="hidden" name="shareId" value={cs.share.shareId} />
      <button type="submit" class="lk-btn ghost wide">Take it back</button>
    </form>
    <p class="meta">This deletes the copy he has, and his answer. Your Plan carries on.</p>
    {#if cs.share.brother && cs.share.by && (cs.share.tweak || cs.share.tweakLost)}<button type="button" class="lk-btn ghost sm" onclick={() => (report = true)}>Report {cs.share.by}</button>{/if}
  {/if}
  <a class="lk-btn ghost wide" href={id === null ? '/better-man/plans' : `/better-man/plans/${id}`}>Back to the Plan</a>
</main>
</LookPage>
{#if cs.state !== 'none' && cs.state !== 'unknown' && cs.share.by}<ReportSheet bind:open={report} kind="member" ref={cs.share.by} targetHandle={cs.share.by} />{/if}

<style>
  .ans { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  .big { margin: 0; font-weight: 700; font-size: calc(18px * var(--lk-a)); overflow-wrap: anywhere; }
  blockquote { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); overflow-wrap: anywhere; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row > * { flex: 1 1 120px; }
  .err { margin: 0; font-weight: 700; }
</style>
