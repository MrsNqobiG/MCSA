<!-- Batch 05 · MJ-27 Play or cheer [D].
     Built with LookPage + kit (Toaster, toast) + ScoringSheet (MJ-29).
     One-tap Play (100%) or Cheer (50%), nothing to learn first (Δ175).
     Supports dual-Fireside membership (?both=1): play one side, optionally cheer the other.
     Reviewed 19 Dec: demo only — the choice is not saved anywhere, and the words say so. -->
<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ScoringSheet from '$lib/components/ScoringSheet.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { FIRESIDES_CHALLENGES_CONFIG, resolveDualFiresideChoice } from '$lib/firesides-challenges.js';

  const ch = FIRESIDES_CHALLENGES_CONFIG.challenges;
  const sideA = $derived((page.url.searchParams.get('sideA') ?? 'Fatherhood').trim().slice(0, 48) || 'Fatherhood');
  const sideB = $derived((page.url.searchParams.get('sideB') ?? 'Money & Hustle').trim().slice(0, 48) || 'Money & Hustle');
  const theme = $derived((page.url.searchParams.get('theme') ?? 'Soccer match').trim().slice(0, 40) || 'Soccer match');
  const inBoth = $derived(page.url.searchParams.get('both') === '1');
  const manPowerOff = $derived(page.url.searchParams.get('mp') === 'off');

  let playSide = $state<string | null>(null);
  let cheerSide = $state<string | null>(null);
  let errorText = $state('');
  let scoringOpen = $state(false);

  async function quickPick(role: 'play' | 'cheer') {
    toast('Demo only: your choice was not saved.', { kind: 'info' });
    await goto(`/challenges/ch-demo-1?part=${role}&side=${encodeURIComponent(sideA)}`);
  }

  async function confirmDual() {
    errorText = '';
    const check = resolveDualFiresideChoice({
      inBoth: true,
      sideAId: 'a',
      sideBId: 'b',
      playSide,
      cheerSide
    });
    if (!check.ok) {
      errorText =
        check.reason === 'same_side_play_and_cheer'
          ? 'Pick one side to play for and the other to cheer (or just one side).'
          : 'Pick at least one Fireside to play or cheer for.';
      return;
    }
    const label = check.playSide ? 'play' : 'cheer';
    toast('Demo only: your choice was not saved.', { kind: 'info' });
    await goto(`/challenges/ch-demo-1?part=${label}&side=${encodeURIComponent(check.playSide === 'b' ? sideB : sideA)}`);
  }
</script>

<svelte:head><title>Play or cheer · Fireside challenge</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="join-ch" data-screen-code="MJ-27" data-dual={inBoth ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{sideA} vs {sideB}</h1>
    <p class="lede">Theme: {theme} · 7 days. One tap to join — nothing to learn first, and nobody loses points.</p>

    {#if manPowerOff}
      <p class="notice" role="note">
        Your Man Power is currently switched off ({ch.manPowerOffOpen}).
      </p>
    {/if}

    {#if inBoth}
      <section class="panel highlight" aria-label="In both Firesides">
        <p><strong>You are in both Firesides.</strong> Play or cheer one side only, or play one side (100%) and cheer the other (50%).</p>

        <div class="dual-group">
          <p class="lk-label">Play for (100%)</p>
          <div class="two-col">
            <button
              type="button"
              class="chip"
              aria-pressed={playSide === 'a'}
              onclick={() => {
                playSide = playSide === 'a' ? null : 'a';
                if (cheerSide === 'a') cheerSide = null;
              }}
            >
              Play: {sideA}
            </button>
            <button
              type="button"
              class="chip"
              aria-pressed={playSide === 'b'}
              onclick={() => {
                playSide = playSide === 'b' ? null : 'b';
                if (cheerSide === 'b') cheerSide = null;
              }}
            >
              Play: {sideB}
            </button>
          </div>
        </div>

        <div class="dual-group">
          <p class="lk-label">Cheer for (50%, optional)</p>
          <div class="two-col">
            <button
              type="button"
              class="chip"
              aria-pressed={cheerSide === 'a'}
              onclick={() => {
                cheerSide = cheerSide === 'a' ? null : 'a';
                if (playSide === 'a') playSide = null;
              }}
            >
              Cheer: {sideA}
            </button>
            <button
              type="button"
              class="chip"
              aria-pressed={cheerSide === 'b'}
              onclick={() => {
                cheerSide = cheerSide === 'b' ? null : 'b';
                if (playSide === 'b') playSide = null;
              }}
            >
              Cheer: {sideB}
            </button>
          </div>
        </div>

        {#if errorText}
          <p class="err" role="alert">{errorText}</p>
        {/if}

        <button type="button" class="lk-btn wide" data-action="mj27.confirmDual" onclick={confirmDual}>
          Join challenge
        </button>
      </section>
    {:else}
      <section class="panel highlight">
        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="mj27.play" onclick={() => quickPick('play')}>
            Play for {sideA}
          </button>
          <button type="button" class="lk-btn ghost wide" data-action="mj27.cheer" onclick={() => quickPick('cheer')}>
            Cheer for {sideA}
          </button>
        </div>
      </section>
    {/if}

    <button
      type="button"
      class="lk-btn ghost wide"
      data-action="mj27.scoring"
      onclick={() => (scoringOpen = true)}
    >
      {ch.scoringTitle}
    </button>
  </main>
</LookPage>

<ScoringSheet bind:open={scoringOpen}/>
<Toaster/>

<style>
  .join-ch { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .dual-group { display: flex; flex-direction: column; gap: 6px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .chip { min-height: 48px; padding: 10px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .err { margin: 0; padding: 10px 12px; border-left: 3px solid var(--w-ember); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
