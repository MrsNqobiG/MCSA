<!-- Batch 05 · MJ-25 Fireside challenge: pick a rival [D].
     Built with LookPage + kit (Toaster, toast, Icon) + ScoringSheet (MJ-29).
     Sensitive Firesides NEVER appear as rivals (Δ125); record shown, NEVER Man Power totals.
     One challenge at a time; 7 days; rival may decline with zero penalty.
     Reviewed 19 Dec: demo only — no challenge store exists, so sending says it was not sent. -->
<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import ScoringSheet from '$lib/components/ScoringSheet.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import {
    drawChallengeTheme,
    eligibleChallengeRivals,
    FIRESIDES_CHALLENGES_CONFIG
  } from '$lib/firesides-challenges.js';

  const ch = FIRESIDES_CHALLENGES_CONFIG.challenges;
  const myFiresideId = $derived((page.url.searchParams.get('from') ?? 'father').trim());
  const alreadyLive = $derived(page.url.searchParams.get('live') === '1');
  const isOffline = $derived(
    page.url.searchParams.get('offline') === '1' || (typeof navigator !== 'undefined' && navigator.onLine === false)
  );

  const rivals = $derived(eligibleChallengeRivals(ch.demoFiresides, myFiresideId));
  let selectedRivalId = $state('money');
  let themeSeed = $state(0);
  let scoringOpen = $state(false);

  const theme = $derived(drawChallengeTheme(themeSeed));
  const selectedRival = $derived(rivals.find((r) => r.id === selectedRivalId) ?? rivals[0] ?? null);

  async function sendChallenge() {
    if (isOffline) {
      toast('Sending a challenge needs signal. Try again once you are back online.', { kind: 'error' });
      return;
    }
    if (!selectedRival) return;
    toast(`Demo only: nothing was sent to ${selectedRival.name}. Showing what the rival would see.`, { kind: 'info' });
    await goto(
      `/challenges/invite?from=Fatherhood&rival=${encodeURIComponent(selectedRival.name)}&theme=${encodeURIComponent(theme.name)}`
    );
  }
</script>

<svelte:head><title>Pick a rival · Fireside challenge</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="new-ch" data-screen-code="MJ-25">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Pick a rival Fireside</h1>
    <p class="lede">
      7 days, story theme only, no stakes. Sensitive Firesides never compete, and rivals can decline with zero penalty (Δ125).
    </p>

    {#if alreadyLive}
      <section class="panel highlight" role="status" data-already-live="true">
        <p><strong>Your Fireside already has a challenge live.</strong></p>
        <p class="meta">One challenge runs at a time. Open your live challenge below.</p>
        <a class="lk-btn wide" href="/challenges/ch-demo-1">Open challenge in progress</a>
      </section>
    {:else if isOffline}
      <section class="panel" role="status">
        <p>Starting a challenge needs signal. Try again once you have connection.</p>
      </section>
    {:else}
      <section class="panel" aria-labelledby="mj25-rivals-h">
        <h2 id="mj25-rivals-h">Qualifying Firesides</h2>
        <div class="rivals" role="radiogroup" aria-label="Qualifying rival Firesides">
          {#each rivals as r (r.id)}
            <button
              type="button"
              class="rival"
              role="radio"
              aria-checked={selectedRival?.id === r.id}
              data-rival-id={r.id}
              onclick={() => (selectedRivalId = r.id)}
            >
              <strong>{r.name}</strong>
              <small>Record: {r.record} · Man Power totals stay private</small>
            </button>
          {/each}
        </div>
      </section>

      <section class="panel highlight" aria-labelledby="mj25-theme-h">
        <div class="theme-head">
          <h2 id="mj25-theme-h">Story theme: {theme.name}</h2>
          <button
            type="button"
            class="lk-btn sm ghost"
            data-action="mj25.redraw"
            onclick={() => (themeSeed += 1)}
          >
            <Icon name="refresh-cw" size={14}/> <span>Redraw</span>
          </button>
        </div>
        <p class="meta">{theme.blurb}</p>
      </section>

      <div class="acts">
        <button type="button" class="lk-btn wide" data-action="mj25.send" onclick={sendChallenge}>
          Send the challenge
        </button>
        <button
          type="button"
          class="lk-btn ghost wide"
          data-action="mj25.scoring"
          onclick={() => (scoringOpen = true)}
        >
          {ch.scoringTitle}
        </button>
      </div>
    {/if}

    <p class="meta">Who in a Fireside may start a challenge: {ch.whoStartsOpen}</p>
  </main>
</LookPage>

<ScoringSheet bind:open={scoringOpen}/>
<Toaster/>

<style>
  .new-ch { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .rivals { display: flex; flex-direction: column; gap: 8px; }
  .rival { min-height: 56px; padding: 12px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); text-align: left; display: flex; flex-direction: column; gap: 2px; cursor: pointer; font: inherit; }
  .rival strong { font-size: calc(15.5px * var(--lk-a)); }
  .rival small { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .rival[aria-checked='true'] { background: var(--t-text); color: var(--t-surface); }
  .rival[aria-checked='true'] small { color: var(--t-surface); }
  .theme-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .theme-head button { display: inline-flex; align-items: center; gap: 6px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
