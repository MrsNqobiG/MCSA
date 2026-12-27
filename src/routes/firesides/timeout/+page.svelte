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
  <main class="timeout lk-open" data-screen-code="MJ-06" data-state={got?.state ?? 'loading'} data-paused={paused.length}>
    <h1>{copy.title}</h1>
    {#if got?.state === 'ok'}
      {#each paused as n (n.id)}
        <h2>{n.room}</h2>
        <NoticeCard notice={n}/>
      {:else}<p class="lede">{copy.nonePaused}</p>{/each}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this pause" retry={load}/>
    {/if}
    <a class="back" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>

<style>
  .timeout { display: flex; flex-direction: column; gap: var(--rel-md); }
  .timeout h2 { letter-spacing: 0; text-transform: none; color: var(--t-muted); margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); }
  /* L1500 (Pull up to the fire): the notice lies open here. What he can and can't do is the one large thing; the facts are thin-lined
     rows under it. Scoped to this page, so MS-19 (the same notice under Messages) keeps its own look. */
  .timeout :global(.panel) { padding: 0; background: none; box-shadow: none; }
  .timeout :global(dl) { grid-template-columns: auto minmax(0, 1fr); gap: 0; }
  .timeout :global(:is(dt, dd)) { margin: 0; padding: 14px 0; border-top: 1px solid var(--lk-hair); }
  .timeout :global(dt) { padding-right: 20px; line-height: calc(1.45 * 15 / 13); }
  /* the decision and his own words take the full width, each under its label */
  .timeout :global(:is(dt:first-of-type, dd:first-of-type, dt:has(+ .words), .words)) { grid-column: 1 / -1; }
  .timeout :global(:is(dt:first-of-type, dt:has(+ .words))) { padding-bottom: 4px; }
  .timeout :global(:is(dt:first-of-type, dd:first-of-type, .words)) { border-top: 0; }
  .timeout :global(dt:first-of-type) { padding-top: 0; }
  .timeout :global(:is(dd:first-of-type, .words)) { padding-top: 0; }
  .timeout :global(dd:first-of-type) { padding-bottom: 22px; font: 500 calc(30px * var(--lk-a)) / 1.14 var(--lk-display); font-synthesis: none; text-wrap: pretty; }
  .timeout :global(.words) { border-radius: 0; background: none; font: 500 calc(21px * var(--lk-a)) / 1.3 var(--lk-display); font-synthesis: none; }
  .timeout :global(.safe) { padding: 14px 0; border-radius: 0; background: none; border-block: 1px solid var(--lk-hair); }
  .timeout .back { min-height: 48px; display: flex; align-items: center; align-self: flex-start; }
</style>
