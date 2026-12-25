<!-- N95 · Challenge in progress (solo) [D] (Screens List §3; Δ008, Δ093, Δ123, Δ131). Reviewed and rebuilt from Gemini batch 13,
     19 Dec 2026. Today's tiny action: Done / Not today → Leave any time (silent). "Done" counts once a day; Not today changes
     nothing. Kept on this phone in localStorage: only a day count and active/left for a NON-health challenge (the alcohol
     challenge is not offered); log-out wipes it. The buttons wait for the page's code. No ranking, no winner, no Man Power. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { dayOf } from '$lib/goals.js';
  import { SOLO_CHALLENGE_KEY, soloChallengeStep, parseChallengeState } from '$lib/better-man-tools.js';

  let { data } = $props();
  const ch = $derived(data.challenge);
  const key = $derived(`${SOLO_CHALLENGE_KEY}:${ch.id}`);
  let progress = $state(parseChallengeState(null));
  let mounted = $state(false);
  let status = $state('');
  const doneToday = $derived(progress.lastDay === dayOf(Date.now()));

  onMount(() => {
    try { progress = parseChallengeState(localStorage.getItem(key)); } catch { /* storage blocked: starts fresh */ }
    mounted = true;
  });

  function act(action: 'done' | 'not_today' | 'leave' | 'resume') {
    progress = soloChallengeStep(progress, action, dayOf(Date.now()));
    try {
      localStorage.setItem(key, JSON.stringify(progress));
      status = action === 'done' ? 'Counted for today.' : action === 'not_today' ? 'Not today. Nothing changes.' : action === 'leave' ? 'You left quietly. Nobody is told.' : 'Back in.';
    } catch {
      status = "This phone won't keep it (private browsing can do this). It counts on this screen only.";
    }
  }
</script>

<svelte:head><title>{ch.title} · Solo challenge</title></svelte:head>

<HelpLink />
<LookPage>
<main class="solo-ch" data-screen-code="N95" data-status={progress.status}>
  <p class="meta">{ch.theme} · {ch.weeks} weeks</p>
  <h1>{ch.title}</h1>
  <p class="lede">{ch.dailyAction}</p>

  <section class="panel">
    <p class="meta">Days you did it</p>
    <p class="big">{progress.days}</p>
    {#if progress.status === 'left'}
      <p>You left this challenge. Your days are still here if you come back.</p>
      <button type="button" class="lk-btn wide" disabled={!mounted} onclick={() => act('resume')}>Start again</button>
    {:else}
      <button type="button" class="lk-btn wide" disabled={!mounted || doneToday} onclick={() => act('done')}>{doneToday ? 'Done today' : 'Done'}</button>
      <button type="button" class="lk-btn ghost wide" disabled={!mounted} onclick={() => act('not_today')}>Not today</button>
      <button type="button" class="lk-btn ghost wide" disabled={!mounted} onclick={() => act('leave')}>Leave the challenge</button>
    {/if}
    <p class="status" role="status" aria-live="polite">{status}</p>
  </section>
  <p class="links"><a href="/better-man/challenges">All challenges</a></p>
</main>
</LookPage>

<style>
  .solo-ch { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  .big { font-size: calc(36px * var(--lk-a)); font-weight: 700; }
  .status { min-height: 1.2em; font-weight: 600; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
