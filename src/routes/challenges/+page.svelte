<!-- Fireside challenges: what is on. F9 (22 Dec 2026). The way in to MJ-25 to MJ-31.
     G109 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { loadHome, timeLeft } from '$lib/challenges-client';

  let got = $state<Awaited<ReturnType<typeof loadHome>> | null>(null);
  const home = $derived(got?.state === 'ok' ? got.home : null);
  async function load() { got = null; got = await loadHome(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>Fireside challenges · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-state={got?.state ?? 'loading'}>
    <h1>Fireside challenges</h1>
    <p class="lede">Two Firesides, seven days, one story. No stakes, and nobody sees a score.</p>
    {#if home}
      {#each [['Yours', home.on.filter((c) => c.mine)], ['Others you can cheer', home.on.filter((c) => !c.mine)]] as const as [title, list] (title)}
        {#if list.length}<section class="panel" aria-label={title}><h2>{title}</h2><ul class="list">
          {#each list as c (c.id)}<li><a href="/challenges/{c.id}">{c.from} and {c.to}</a><br>{c.theme} · {c.phase === 'invited' ? 'Waiting for an answer' : timeLeft(c.endsAt ?? '')}</li>{/each}
        </ul></section>{/if}
      {/each}
      {#if !home.on.length}<p class="panel" role="status">No challenge is on right now.</p>{/if}
      <a class="lk-btn wide" href="/challenges/new">Pick a rival</a>
      <div class="links"><a class="go" href="/challenges/leaderboard">See the board</a><a class="go" href="/challenges/scoring">How scoring works</a></div>
    {:else}{#if got?.state === 'members_only'}<p class="panel" role="status">This part is for members. Your staff account doesn't use it.</p>{:else}<PageState state={got?.state ?? 'loading'} what="the challenges" retry={load}/>{/if}{/if}
    <p class="small"><a href="/?screen=rooms">Back to the Firesides</a></p>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
  .list a { display: inline-flex; align-items: center; min-height: 48px; font: 500 min(calc(34px * var(--lk-a)), 12vw) / 1.08 var(--lk-display); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; color: var(--t-text); }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
  .links { display: flex; flex-wrap: wrap; gap: 0 24px; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
</style>
