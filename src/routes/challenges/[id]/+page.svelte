<!-- Batch 05 · MJ-28 Challenge in progress [D].
     Built with LookPage + Icon + ScoringSheet (MJ-29).
     Shows theme story art, days left, handles playing & cheering (ZERO live score numbers; Man Power totals stay hidden),
     and his part ("You're playing" / "You're cheering"). Sensitive Firesides never shown. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ScoringSheet from '$lib/components/ScoringSheet.svelte';
  import { FIRESIDES_CHALLENGES_CONFIG } from '$lib/firesides-challenges.js';

  const ch = FIRESIDES_CHALLENGES_CONFIG.challenges;
  const sensitiveBlocked = $derived(page.url.searchParams.get('sensitive') === '1');
  const sideName = $derived((page.url.searchParams.get('side') ?? 'Fatherhood').trim().slice(0, 48) || 'Fatherhood');
  const part = $derived(page.url.searchParams.get('part') === 'cheer' ? 'cheer' : 'play');
  const daysLeft = $derived(Math.max(1, Math.min(7, Number(page.url.searchParams.get('days') ?? '4') || 4)));
  const isOffline = $derived(
    page.url.searchParams.get('offline') === '1' || (typeof navigator !== 'undefined' && navigator.onLine === false)
  );

  let scoringOpen = $state(false);
  const playingHandles = ['Member001_demo', 'Member003_demo', 'Member007_demo'];
  const cheeringHandles = ['Member009_demo', 'Member012_demo'];
</script>

<svelte:head><title>Challenge in progress · Firesides</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="live-ch" data-screen-code="MJ-28" data-no-live-scores="true">
    {#if sensitiveBlocked}
      <h1>Challenge not available</h1>
      <section class="panel" role="status">
        <p>Sensitive Firesides never enter challenges.</p><!-- Δ125 -->
        <a class="lk-btn wide" href="/?screen=rooms">Back to Firesides</a>
      </section>
    {:else}
      <p class="lk-label demo-chip" role="note">DEMO DATA</p>
      <h1>{sideName} vs {sideName === 'Money & Hustle' ? 'Fatherhood' : 'Money & Hustle'}</h1>

      {#if isOffline}
        <p class="notice" role="status">You're offline. This is sample data; nothing is saved on your phone.</p>
      {/if}

      <section class="story-art" aria-label="Challenge theme">
        <span class="emblem" aria-hidden="true"><Icon name="flame" size={28}/></span>
        <p class="theme-title">Soccer match</p>
        <p class="days">{daysLeft} {daysLeft === 1 ? 'day' : 'days'} left · No live scores shown</p>
        <p class="your-part" role="status">
          {part === 'cheer' ? `You're cheering for ${sideName}` : `You're playing for ${sideName}`}
        </p>
      </section>

      <section class="panel" aria-labelledby="mj28-play-h">
        <h2 id="mj28-play-h">Playing for {sideName}</h2>
        <ul class="handles">
          {#each playingHandles as h (h)}
            <li>@{h}</li>
          {/each}
        </ul>
        <h3 class="sub-h">Cheering</h3>
        <ul class="handles">
          {#each cheeringHandles as h (h)}
            <li>@{h}</li>
          {/each}
        </ul>
        <p class="meta">Man Power totals stay private. At the end of 7 days, the result card shows win, loss, or draw — never numbers.</p>
      </section>

      <button
        type="button"
        class="lk-btn ghost wide"
        data-action="mj28.scoring"
        onclick={() => (scoringOpen = true)}
      >
        {ch.scoringTitle}
      </button>

      <p class="small"><a href="/?screen=home">Back to Majita</a></p>
    {/if}
  </main>
</LookPage>

<ScoringSheet bind:open={scoringOpen}/>

<style>
  .live-ch { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); }
  .story-art { padding: 20px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  .emblem { width: 52px; height: 52px; border-radius: 50%; background: var(--t-wash); color: var(--w-ember); display: grid; place-items: center; }
  .theme-title { margin: 4px 0 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); }
  .days { margin: 0; font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .your-part { margin: 6px 0 0; padding: 6px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .sub-h { margin: 8px 0 0; font: 700 calc(12px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-muted); }
  .handles { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .handles li { padding: 6px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
</style>
