<!-- Batch 06 · MJ-31 Fireside leaderboard [D].
     Qualifying non-sensitive Firesides ranked by challenge record (wins, draws, losses, win streak).
     Man Power totals stay hidden; declined challenges stay hidden (Δ145); men are NEVER ranked. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { MAJITA_P2, rankFiresideLeaderboard } from '$lib/majita-part2.js';

  const copy = MAJITA_P2.mj31;
  const rows = rankFiresideLeaderboard(copy.demoRows);
</script>

<svelte:head><title>{copy.title} · Firesides</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lb" data-screen-code="MJ-31" data-no-manpower-totals="true">
    <div class="top-tags">
      <span class="tag">{copy.seasonLabel}</span>
      <span class="tag">DEMO DATA</span>
    </div>

    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <table class="board">
      <caption class="sr-only">Fireside challenge standings by win-draw-loss record</caption>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Fireside</th>
          <th scope="col">W–D–L</th>
          <th scope="col">Streak</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row, i (row.id)}
          <tr data-fireside-id={row.id}>
            <td>{i + 1}</td>
            <th scope="row">
              <a class="room-link" href="/?screen=room">{row.name}</a>
            </th>
            <td>{row.wins}–{row.draws}–{row.losses}</td>
            <td>{row.winStreak}W</td>
          </tr>
        {/each}
      </tbody>
    </table>

    <p class="notice" role="note">
      <span class="ni" aria-hidden="true"><Icon name="info" size={18}/></span>
      <span>{copy.breakMonthNote}</span>
    </p>

    <div class="acts">
      <a class="lk-btn wide" href="/challenges/new">Pick a rival Fireside</a>
      <a class="lk-btn ghost wide" href="/challenges/walkthrough">Challenge walkthrough</a>
    </div>
  </main>
</LookPage>

<style>
  .lb { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-tags { display: flex; flex-wrap: wrap; gap: 8px; }
  .tag { padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; }
  .board { width: 100%; border-collapse: collapse; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); overflow: hidden; }
  .board th, .board td { padding: 12px 10px; text-align: left; font-size: calc(14px * var(--lk-a)); border-bottom: 1px solid var(--lk-hair); }
  .board thead th { font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-muted); background: var(--t-wash); }
  .board tbody tr:last-child th, .board tbody tr:last-child td { border-bottom: 0; }
  .room-link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
