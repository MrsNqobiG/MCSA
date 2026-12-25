<!-- MJ-06 Timeout notice. F5 (22 Dec 2026): real. ?room=<id> is where he tried to post; the pause itself, its reason and its end
     come from the server. One room only, and never Help. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import NoticeCard from '$lib/look/NoticeCard.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { MAJITA_P2 } from '$lib/majita-part2.js';
  import { loadNotices } from '$lib/notices-client';

  const copy = MAJITA_P2.mj06;
  let got = $state<Awaited<ReturnType<typeof loadNotices>> | null>(null);
  async function load() { got = null; got = await loadNotices(fetch); }
  onMount(() => { void load(); });
  const room = $derived(page.url.searchParams.get('room'));
  const paused = $derived(got?.state === 'ok' ? got.notices.filter((n) => n.kind === 'timeout' && n.state === 'active' && (!room || n.roomId === room)) : []);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="timeout" data-screen-code="MJ-06" data-state={got?.state ?? 'loading'} data-paused={paused.length}>
    <h1>{copy.title}</h1>
    {#if got?.state === 'ok'}
      {#each paused as n (n.id)}
        <h2>{n.room}</h2>
        <NoticeCard notice={n}/>
      {:else}<p class="lede">{copy.nonePaused}</p>{/each}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this pause" retry={load}/>
    {/if}
    <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>

<style>
  .timeout { display: flex; flex-direction: column; gap: var(--rel-md); }
  .timeout h2 { letter-spacing: 0; text-transform: none; color: var(--t-text); margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); }
</style>
