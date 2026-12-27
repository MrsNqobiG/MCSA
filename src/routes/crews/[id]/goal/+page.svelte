<!-- MJ-33 Crew goal. F7 (22 Dec 2026): real, POST /api/crews/[id]/goal. Only "done" is shown: never who is not, no winner, no
     Man Power. Goals come from one reviewed list, so nothing a man types is shown to the others here.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Hearth from '$lib/look/Hearth.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { page } from '$app/state';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { crewWhyNot, goal, loadCrew } from '$lib/crews-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadCrew>> | null>(null);
  const crew = $derived(got?.state === 'ok' ? got.crew : null);
  let error = $state(''), busy = $state(false);
  async function load() { got = null; got = await loadCrew(fetch, id); }
  onMount(() => { void load(); });
  async function act(g: { goal: string } | { done: boolean }) {
    if (!crew || busy) return;
    busy = true; error = '';
    const r = await goal(fetch, id, g);
    if (r.ok || r.reason === 'already_set') { const again = await loadCrew(fetch, id); if (again.state === 'ok') got = again; }
    if (!r.ok) error = crewWhyNot('Not saved.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Crew goal · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-goal lk-open" data-screen-code="MJ-33" data-state={got?.state ?? 'loading'}>
    {#if crew}<Hearth level={crew.goal?.mine ? 1 : 0.72}/>{/if}
    <h1>This week's goal</h1>
    {#if crew}
      <p class="lede">One small goal for the whole crew, Monday to Sunday. Nobody wins and nobody loses.</p>
      {#if crew.goal}
        <section class="panel">
          <h2>{crew.goal.text}</h2>
          <div aria-live="polite">{#if crew.goal.mine || crew.goal.done.length}<p data-done>Done: {[...(crew.goal.mine ? ['you'] : []), ...crew.goal.done].join(', ')}</p>{:else}<p>Tap below when you have done it.</p>{/if}</div>
          <button type="button" class={crew.goal.mine ? 'lk-btn ghost wide' : 'lk-btn wide'} data-action="mj33.done" disabled={busy} onclick={() => act({ done: !crew.goal?.mine })}>{crew.goal.mine ? 'Take my tick back' : 'I did it'}</button>
        </section>
      {:else}
        <section class="panel" aria-labelledby="mj33-p">
          <h2 id="mj33-p">Pick one for your crew</h2>
          <p>The first pick is the goal for this week.</p>
          <div class="picks">{#each CREWS_COMMUNITY.crews.goals as g (g)}<button type="button" class="pick" disabled={busy} onclick={() => act({ goal: g })}>{g}</button>{/each}</div>
        </section>
      {/if}
      {#if error}<p class="err" role="alert">{error}</p>{/if}
    {:else}<PageState state={got?.state ?? 'loading'} what="this goal" retry={load} gone="You are not in this crew."/>{/if}
    <p class="small"><a href="/crews/{id}">Back to the crew</a></p>
  </main>
</LookPage>

<style>
  .crew-goal { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .crew-goal h1:not(:first-child) { margin-top: 0; }
  .panel h2 { margin: 0; text-wrap: balance; font: 500 min(calc(38px * var(--lk-a)), 13vw) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  /* L1506: each goal is a line he can pick, not another bar */
  .pick { width: 100%; min-height: 60px; padding: 12px 0; border: 0; border-top: 1px solid var(--lk-hair); background: none; color: var(--t-text); font: 500 min(calc(23px * var(--lk-a)), 10vw) / 1.18 var(--lk-display); font-synthesis: none; text-align: left; }
  .picks { border-bottom: 1px solid var(--lk-hair); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
