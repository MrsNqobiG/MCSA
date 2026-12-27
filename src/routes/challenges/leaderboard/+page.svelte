<!-- MJ-31 The Fireside board. F9 (22 Dec 2026): real. Firesides by record this season; never a man, never Man Power. Stand-in: a season
     is a quarter of the year.
     G109 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { loadBoard } from '$lib/challenges-client';

  let got = $state<Awaited<ReturnType<typeof loadBoard>> | null>(null);
  const board = $derived(got?.state === 'ok' ? got.board : null);
  async function load() { got = null; got = await loadBoard(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>The Fireside board · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-screen-code="MJ-31" data-state={got?.state ?? 'loading'}>
    <h1>The Fireside board</h1>
    {#if board}
      <p class="lede">{board.season}. It starts again each season. Firesides are ranked, men never are.</p>
      {#if board.rows.length}
        <div class="fit"><table class="board" aria-label="Firesides by challenge record this season">
          <thead><tr><th scope="col">Place</th><th scope="col">Fireside</th><th scope="col">Won</th><th scope="col">Drew</th><th scope="col">Lost</th></tr></thead>
          <tbody>{#each board.rows as r (r.id)}<tr data-fireside={r.id}><td>{r.place}</td><th scope="row">{r.name}{#if r.streak > 1}<small>{r.streak} wins in a row</small>{/if}</th><td>{r.wins}</td><td>{r.draws}</td><td>{r.losses}</td></tr>{/each}</tbody>
        </table></div>
      {:else}<p class="panel" role="status">No challenge has finished this season yet.</p>{/if}
    {:else}{#if got?.state === 'members_only'}<p class="panel" role="status">This part is for members. Your staff account doesn't use it.</p>{:else}<PageState state={got?.state ?? 'loading'} what="the board" retry={load}/>{/if}{/if}
    <a class="lk-btn wide" href="/challenges/new">Pick a rival</a>
    <p class="small"><a href="/challenges">All challenges</a></p>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .board { width: 100%; border-collapse: collapse; font-size: calc(15px * var(--lk-a)); }
  .board th, .board td { padding: 14px 8px 14px 0; border-bottom: 1px solid var(--lk-hair); text-align: left; font-weight: 500; overflow-wrap: anywhere; }
  .board thead th { font-size: calc(13px * var(--lk-a)); }
  .board tbody th { font: 500 min(calc(25px * var(--lk-a)), 10vw) / 1.15 var(--lk-display); }
  .board tbody td { font-variant-numeric: tabular-nums; }
  .board tbody td:first-child { color: var(--w-ember-text); font: 500 min(calc(25px * var(--lk-a)), 10vw) / 1.15 var(--lk-display); }
  .board small { display: block; font-family: var(--lk-body, system-ui, sans-serif); font-size: calc(13px * var(--lk-a)); }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
  /* L1517: five columns do not fit large text on a small phone, and the words broke inside themselves ("Pl-ac-e"). There, each Fireside is a block: its place and name, then Won, Drew and Lost. */
  .fit { container-type: inline-size; font-size: calc(16px * var(--lk-a)); }
  @container (max-width: 14em) {
    .board, .board tbody { display: block; }
    .board thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .board tbody tr { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 20px; padding: 14px 0; border-bottom: 1px solid var(--lk-hair); }
    .board tbody :is(th, td) { padding: 0; border: 0; }
    .board tbody td:first-child { flex: none; width: 1.2em; }
    .board tbody th { flex: 1 0 calc(100% - 60px - 1.2em); max-width: calc(100% - 60px); }
    .board tbody td:not(:first-child)::before { font-size: calc(13px * var(--lk-a)); }
    .board td:nth-child(3)::before { content: 'Won '; } .board td:nth-child(4)::before { content: 'Drew '; } .board td:nth-child(5)::before { content: 'Lost '; }
  }
</style>
