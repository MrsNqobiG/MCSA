<!-- Fireside challenges: what is on. F9 (22 Dec 2026). The way in to MJ-25 to MJ-31. -->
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
  <main class="f9" data-state={got?.state ?? 'loading'}>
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
      <a class="lk-btn ghost wide" href="/challenges/leaderboard">See the board</a>
      <a class="lk-btn ghost wide" href="/challenges/scoring">How scoring works</a>
    {:else}{#if got?.state === 'members_only'}<p class="panel" role="status">This part is for members. Your staff account doesn't use it.</p>{:else}<PageState state={got?.state ?? 'loading'} what="the challenges" retry={load}/>{/if}{/if}
    <p class="small"><a href="/?screen=rooms">Back to the Firesides</a></p>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
  .list a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 600; color: var(--t-text); }
  .small { font-size: calc(14px * var(--lk-a)); }
</style>
