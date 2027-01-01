<!-- N116 Choose a co-signer. "Who'll back this Plan?": his grootman pre-picked if he has one, or a brother from his crew (F12) →
     what the co-signer sees → his yes → Send / Skip. The Plan has already started and never waits. The form appears only once his
     Plan has loaded from this phone, so it can't be sent empty. A pro is never a choice. Moderators and "myself" are not offered. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { checkNow, keepWords, NO_ANSWER_BUTTON } from '$lib/keep-words.js';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ifThen, daysShowedUp } from '$lib/goals.js';
  import { planIdOf, cosignState, stillAsked, PLANS_COPY } from '$lib/plans.js';
  import { loadPlans, type PlanRow } from '$lib/plans-client';
  import { changeGoal } from '$lib/goals-store.js';
  import grootman from '../../../../../../config/grootman.v0.json';

  let { data, form } = $props();
  const id = $derived(planIdOf(page.url.searchParams.get('plan')));
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let row = $state<PlanRow | null>(null);
  const already = $derived(row ? cosignState(row.goal, data.shares).state : 'none');
  const live = $derived(!!row && stillAsked(cosignState(row.goal, data.shares)));
  const GROOTMAN = ' grootman'; // a leading space: never a handle
  let picked = $state<string | null>(null), busy = $state(false), noAnswer = $state('');
  const say = (line: string) => { noAnswer = line; if (line === NO_ANSWER_BUTTON) void tick().then(() => document.getElementById('choose-said')?.focus()); }; // the button he pressed is far below it
  /** every answer that isn't a new page is said at the top, far above the button he pressed: he is taken to it */
  const send = (input: Parameters<ReturnType<typeof keepWords>>[0]) => {
    const then = keepWords(say, NO_ANSWER_BUTTON, (on) => { busy = on; })(input);
    return then && (async (r: Parameters<typeof then>[0]) => { await then(r); await tick(); document.getElementById('choose-said')?.focus(); });
  };
  const to = $derived(picked ?? (data.grootman ? GROOTMAN : ''));

  onMount(async () => {
    if (id === null) { view = 'missing'; return; }
    const r = await loadPlans();
    if (r.state !== 'ready') { view = 'unavailable'; return; }
    row = r.rows.find((x) => x.id === id) ?? null;
    if (row && !row.goal.ref) { // kept with the Plan before anything is sent
      const ref = crypto.randomUUID();
      try { await changeGoal(id, (g) => ({ ...g, ref: g.ref ?? ref })); } catch { view = 'unavailable'; return; }
      const again = await loadPlans();
      row = (again.state === 'ready' && again.rows.find((x) => x.id === id)) || null;
    }
    view = row ? 'ready' : 'missing';
  });
</script>

<svelte:head><title>Choose a co-signer · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="cs" data-screen-code="N116">
  <h1>Who'll back this Plan?</h1>
  {#if noAnswer}<p id="choose-said" class="err" role="alert" tabindex="-1">{noAnswer}</p><button type="button" class="lk-btn wide" onclick={() => void checkNow(say, async () => { await invalidateAll(); return !data.sharesFailed; })}>Check now</button>
  {:else if form?.message && !busy}<p id="choose-said" class="err" role="alert" tabindex="-1">{form.message}</p>{/if}

  {#if !data.signedIn}
    <p>Sign in to ask someone to co-sign. Your Plan works without one. <a href="/signin">Sign in</a></p>
  {:else if data.sharesFailed}
    <p role="alert">We couldn't load your grootman and your brothers just now, so a co-signer can't be asked. Your Plan carries on. <a class="again" href={page.url.pathname + page.url.search} data-sveltekit-reload>Try again</a></p>
  {:else if view === 'loading'}
    <p role="status">Loading your Plan…</p>
  {:else if view === 'unavailable'}
    <p role="alert">This phone's browser won't open its private storage, so the Plan can't load here.</p>
  {:else if view === 'missing' || !row}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else if live}
    <p>You've already asked someone about this Plan.</p>
    <a class="lk-btn wide" href="/better-man/plans/cosign/{already === 'waiting' ? 'sent' : 'answer'}?plan={row.id}">See where it stands</a>
  {:else}
    <p class="lede">Plan: <strong>{row.goal.title}</strong>. It has already started; a co-signer is a bonus, never a gate.</p>
    {#if data.grootman || data.brothers.length}
      <form method="POST" action="?/{to === GROOTMAN ? 'share' : 'brother'}&plan={row.id}" class="send" use:enhance={send}>
        <fieldset class="who">
          <legend>Co-signer</legend>
          {#if data.grootman}<label class="pick"><input type="radio" name="who" checked={to === GROOTMAN} onchange={() => (picked = GROOTMAN)} /> <span>Your grootman, <strong>{data.grootman}</strong></span></label>{/if}
          {#each data.brothers as b (b)}<label class="pick"><input type="radio" name="who" checked={to === b} onchange={() => (picked = b)} /> <span>{b}<small>From your crew</small></span></label>{/each}
        </fieldset>
        <p class="meta">{PLANS_COPY.cosign.whatTheySee} {PLANS_COPY.cosign.brother.note}</p>
        <input type="hidden" name="to" value={to} />
        <input type="hidden" name="ref" value={row.goal.ref} />
        <input type="hidden" name="title" value={row.goal.title} />
        <input type="hidden" name="step" value={ifThen(row.goal.step)} />
        <input type="hidden" name="days" value={daysShowedUp([row.goal])} />
        {#if to === GROOTMAN}<p class="word">{grootman.consent.wording}</p>{/if}
        <label class="agree"><input type="checkbox" name="consented" required /> {to === GROOTMAN ? grootman.consent.yes : PLANS_COPY.cosign.brother.agree}</label>
        <button type="submit" class="lk-btn wide" disabled={busy || !to}>{busy ? 'Sending…' : to ? 'Send' : 'Pick someone first'}</button>
      </form>
    {:else}
      <p>{PLANS_COPY.cosign.noneYet}</p>
      <a class="lk-btn wide" href="/crews">Find a crew</a>
    {/if}
  {/if}
  <a class="lk-btn ghost wide" href={id === null ? '/better-man/plans' : `/better-man/plans/${id}`}>Skip</a>
</main>
</LookPage>

<style>
  .again { display: inline-flex; align-items: center; min-height: 48px; }
  .cs { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  .lede { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .who { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  legend { font-weight: 700; margin-bottom: 4px; }
  .pick { margin: 0; min-height: 48px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .pick input { width: 24px; height: 24px; flex: none; accent-color: var(--t-accent); }
  .pick span { overflow-wrap: anywhere; min-width: 0; }
  .pick small { display: block; color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .send { display: flex; flex-direction: column; gap: 10px; }
  .word { margin: 0; line-height: 1.5; }
  .agree { display: flex; align-items: flex-start; gap: 10px; font-weight: 600; min-height: 48px; }
  .agree input { accent-color: var(--t-accent); min-width: 24px; min-height: 24px; margin-top: 2px; }
  .err { margin: 0; font-weight: 700; }
</style>
