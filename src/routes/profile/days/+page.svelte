<!-- N27 Days you showed up. F3 (22 Dec 2026): real. The total only grows; months show the days he was here and say nothing
     about the others (Δ130). G107 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { daysByMonth, PROFILE_SETTINGS } from '$lib/profile-settings.js';
  import { loadMine, longDay } from '$lib/progress-client';

  const copy = PROFILE_SETTINGS.n27;
  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  async function load() { got = null; got = await loadMine(fetch); }
  onMount(() => { void load(); });
  const months = $derived(got?.state === 'ok' ? daysByMonth(got.days) : []);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="N27" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    {#if got?.state === 'ok'}
      {#if got.days.length || got.planDays}
        <section>
          <p class="big" data-days-total={got.days.length}>{got.days.length}</p>
          <p class="meta">{copy.lead}</p>
          {#if got.planDays}<p class="meta" data-plan-days={got.planDays}>{got.planDays === 1 ? '1 more day' : `${got.planDays} more days`} with a Plan step. Your Plans stay on this phone, so that part does too.</p>{/if}
        </section>
        {#each months as m (m.id)}
          <section class="month" aria-labelledby="n27-{m.id}">
            <h2 id="n27-{m.id}">{m.name}</h2>
            <ul>{#each m.days as d (d)}<li><span aria-hidden="true">{Number(d.slice(8))}</span><span class="sr-only">{longDay(d)}</span></li>{/each}</ul>
          </section>
        {/each}
      {:else}<EmptyState icon="calendar" text={copy.emptyText} href="/?screen=home" cta="Go to Majita"/>{/if}
      <p class="meta">{copy.whatCounts}</p>
      {#if got.plansUnread}<p class="meta" role="note">Your Plans on this phone couldn't be read, so their steps are not counted here.</p>{/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your days" retry={load}/>
    {/if}
    <a class="quiet" href="/?screen=profile">Back to my profile</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  section { display: flex; flex-direction: column; gap: 10px; }
  .month { padding-top: 20px; border-top: 1px solid var(--lk-hair); }
  .big { margin: 0; font: 500 calc(112px * var(--lk-a)) / 0.9 var(--lk-display); font-variant-numeric: lining-nums; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  li { min-width: calc(40px * var(--lk-a)); min-height: calc(40px * var(--lk-a)); display: grid; place-items: center; border-radius: 50%; background: var(--w-ember); color: var(--w-on-ember); font-weight: 700; font-size: calc(14px * var(--lk-a)); }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
