<!-- Batch 12 part 2 · N116 Choose a co-signer [D]. Built by the Screens builder, 19 Dec 2026. "Who'll back this Plan?" →
     his grootman pre-picked → the other choices (a brother, a moderator, myself) shown as NOT BUILT → what the co-signer
     sees → the recorded consent wording (config/grootman.v0.json, the same as /goals) → Send / Skip. Send is the existing
     server share; the Plan has already started and never waits for a co-signer. The form only appears once his Plan has
     loaded from this phone, so it can never be sent empty or early. A pro is never a co-signer option. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ifThen, daysShowedUp } from '$lib/goals.js';
  import { planIdOf, cosignState, PLANS_COPY } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import grootman from '../../../../../../config/grootman.v0.json';

  let { data, form } = $props();
  const id = $derived(planIdOf(page.url.searchParams.get('plan')));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let row = $state<PlanRow | null>(null);
  const already = $derived(row ? cosignState(row.goal, data.shares).state : 'none');

  onMount(async () => {
    if (id === null) { view = 'missing'; return; }
    const r = await loadPlans();
    if (r.state !== 'ready') { view = 'unavailable'; return; }
    row = r.rows.find((x) => x.id === id) ?? null;
    view = row ? 'ready' : 'missing';
  });
</script>

<svelte:head><title>Choose a co-signer · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="cs" data-screen-code="N116">
  <h1>Who'll back this Plan?</h1>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}

  {#if !data.signedIn}
    <p>Sign in to ask someone to co-sign. Your Plan works without one. <a href="/signin">Sign in</a></p>
  {:else if data.sharesFailed}
    <p role="alert">No connection to the server right now, so a co-signer can't be asked. Your Plan carries on.</p>
  {:else if view === 'loading'}
    <p role="status">Loading your Plan…</p>
  {:else if view === 'unavailable'}
    <p role="alert">This phone's browser won't open its private storage, so the Plan can't load here.</p>
  {:else if view === 'missing' || !row}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else if already !== 'none'}
    <p>You've already asked your grootman about this Plan.</p>
    <a class="lk-btn wide" href="/better-man/plans/cosign/{already === 'waiting' ? 'sent' : 'answer'}?plan={row.id}">See where it stands</a>
  {:else}
    <p class="lede">Plan: <strong>{row.goal.title}</strong>. It has already started; a co-signer is a bonus, never a gate.</p>
    <fieldset class="who">
      <legend>Co-signer</legend>
      {#if data.grootman}
        <p class="pick on"><span class="dot" aria-hidden="true">●</span> Your grootman, <strong>@{data.grootman}</strong> (picked for you)</p>
      {:else}
        <p class="pick off">No grootman yet, so there's nobody to ask for now.</p>
      {/if}
      {#each PLANS_COPY.cosign.notBuiltOptions as o (o)}
        <p class="pick off">{o}: not built yet</p>
      {/each}
      <p class="meta">{PLANS_COPY.cosign.notBuiltNote}</p>
    </fieldset>

    {#if data.grootman}
      <form method="POST" action="?/share&plan={row.id}" class="send">
        <p class="meta">{PLANS_COPY.cosign.whatTheySee}</p>
        <input type="hidden" name="title" value={row.goal.title} />
        <input type="hidden" name="step" value={ifThen(row.goal.step)} />
        <input type="hidden" name="days" value={daysShowedUp([row.goal])} />
        <p class="word">{grootman.consent.wording}</p>
        <label class="agree"><input type="checkbox" name="consented" required /> {grootman.consent.yes}</label>
        <button type="submit" class="lk-btn wide">Send</button>
      </form>
    {/if}
  {/if}
  <a class="lk-btn ghost wide" href={id === null ? '/better-man/plans' : `/better-man/plans/${id}`}>Skip</a>
</main>
</LookPage>

<style>
  .cs { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  .lede { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .who { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  legend { font-weight: 700; margin-bottom: 4px; }
  .pick { margin: 0; min-height: 48px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .pick.off { color: var(--t-muted); }
  .pick.on { font-weight: 600; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .send { display: flex; flex-direction: column; gap: 10px; }
  .word { margin: 0; line-height: 1.5; }
  .agree { display: flex; align-items: flex-start; gap: 10px; font-weight: 600; min-height: 48px; }
  .agree input { min-width: 24px; min-height: 24px; margin-top: 2px; }
  .err { margin: 0; font-weight: 700; }
</style>
