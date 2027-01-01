<!-- BM-08 Co-sign answer (his view): co-signed / a suggested line with Use it · Keep mine / he can't this time / no answer yet.
     The Plan carries on whatever the answer. "Use it" changes only his step's "I will" part, on this phone, when he taps it. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { changeGoal } from '$lib/goals-store.js';
  import { ifThen } from '$lib/goals.js';
  import { planIdOf, cosignState, useTweak, stillAsked, PLANS_COPY } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { WAITING, watchNews } from '$lib/plan-news';

  let data = $state(WAITING); // F54: asked for after the page opens, so the page opens with no signal
  onMount(() => watchNews((n) => (data = n)));
  let report = $state(false);
  const id = $derived(planIdOf(page.url.searchParams.get('plan')));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let row = $state<PlanRow | null>(null);
  let busy = $state(false);
  let error = $state('');
  const said = $derived(page.url.searchParams.get('told'));
  const cs = $derived(row ? cosignState(row.goal, data.shares) : { state: 'none' as const });
  const who = $derived(cs.state === 'none' ? '' : (cs.share.by ?? (cs.share.brother ? 'A brother' : 'The grootman you had then')));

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
<PlainForms />
<LookPage>
<main class="ans" data-screen-code="BM-08">
  <h1>Co-sign answer</h1>
  {#if error}<p class="err" role="alert">{error}</p>{/if}
  {#if !data.signedIn}
    <p>Sign in to see your co-sign answers. <a href="/signin">Sign in</a></p>
  {:else if data.waiting}
    <p role="status" class="lk-wait">Checking the co-sign news…<Slow /></p>
  {:else if data.sharesFailed}
    <p role="alert">The co-sign news can't load right now, so the answer can't show. Your Plan carries on.</p>
  {:else if view === 'loading'}
    <p role="status" class="lk-wait">Loading…</p>
  {:else if view === 'unavailable'}
    <p role="alert"><StillClearing stores={['mcsa-goals']}>This phone's browser won't open its private storage, so the Plan can't load here.</StillClearing></p>
  {:else if view === 'missing' || !row}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else if cs.state === 'cosigned'}
    <p class="big">Co-signed by {who}. Respect.</p>
    {#if cs.share.tweak}<p class="meta">He also suggested: {cs.share.tweak}</p>{/if}
    {#if said === 'no'}<p class="err" role="alert">That was not sent. This is how it stands now.</p>{/if}
    {#if cs.share.brother && cs.share.by}
      {#if cs.share.did === 'told'}<p role="status">You told {who} you did it. He hasn't confirmed it yet.</p>
      {:else if cs.share.did}<p role="status">{who} confirmed that you did it. Sharp. You can tell him again tomorrow.</p>
      {:else}
        <form method="POST" action="/better-man/plans/cosign/sent?/did&plan={row.id}">
          <input type="hidden" name="shareId" value={cs.share.shareId} />
          <button type="submit" class="lk-btn wide">Tell {who} I did it</button>
        </form>
        <p class="meta">He sees only that you did the step he co-signed, and can confirm it. If your Man Power is on, a confirmed step earns points once a day.</p>
      {/if}
    {/if}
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
    <p>There's no co-sign request for this Plan.</p>
    <a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={row.id}">Ask someone to co-sign</a>
  {/if}
  {#if row && cs.state !== 'none' && cs.state !== 'waiting'}
    {#if cs.state === 'tweak' && !stillAsked(cs)}<a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={row.id}">Pick someone else</a>{/if}
    <form method="POST" action="/better-man/plans/cosign/sent?/cancel&plan={row.id}">
      <input type="hidden" name="shareId" value={cs.share.shareId} />
      <button type="submit" class="lk-btn ghost wide">Take it back</button>
    </form>
    <p class="meta">This deletes the copy he has, and his answer. Your Plan carries on.</p>
    {#if cs.share.brother && cs.share.by && cs.share.tweak}<button type="button" class="lk-btn ghost sm" onclick={() => (report = true)}>Report {cs.share.by}</button>{/if}
  {/if}
  <a class="lk-btn ghost wide" href={id === null ? '/better-man/plans' : `/better-man/plans/${id}`}>Back to the Plan</a>
</main>
</LookPage>
{#if cs.state !== 'none' && cs.share.by}<ReportSheet bind:open={report} kind="member" ref={cs.share.by} targetHandle={cs.share.by} />{/if}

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
