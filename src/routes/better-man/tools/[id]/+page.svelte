<!-- BM-36 · Tool player (calm shell) [D] (Screens List §3; Coping Toolkit spec §2; Δ058). Reviewed and rebuilt from Gemini
     batch 13, 19 Dec 2026, for the tools that are steps rather than a breathing pace (the breathing tools redirect to the
     existing calm shell, /tools/box and /tools/sigh). Help comes first; Stop is always visible; length 1, 2 or 5 minutes
     (2 by default); a plain count that changes once a second at most; nothing flashes. End → BM-38. Gemini's player stepped
     every tool on a fixed 4-second beat whatever the tool was; that was dropped. Not built: the quiet "Share how it went"
     link (HP-30) and sound/haptic cues. -->
<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { load as loadPrefs, canVibrate } from '$lib/access-prefs.js';
  import { BETTER_MAN_TOOLS, TOOL_MINUTES, makesPlan } from '$lib/better-man-tools.js';

  let { data } = $props();
  const tool = $derived(data.tool);
  const from = $derived(page.url.searchParams.get('from') === 'heavy' ? '?from=heavy' : '');

  // G54: a tap before this code runs did nothing, so nothing here can be pressed until it works
  let ready = $state(false);
  onMount(() => { ready = true; calm = loadPrefs().calm; });
  // F420: his choice each time, off to start with, and never offered on the calm screen
  let calm = $state(true), cue = $state(false);
  let audio: AudioContext | undefined;
  function ring() {
    if (!cue) return;
    try {
      if (canVibrate(loadPrefs())) navigator.vibrate(200);
      if (!audio) return;
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.frequency.value = 440; g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1);
      o.connect(g).connect(audio.destination); o.start(); o.stop(t + 1);
    } catch { /* the page still moves on */ }
  }
  let minutes = $state(2);
  let running = $state(false);
  let left = $state(0);
  let timer: ReturnType<typeof setInterval> | undefined;

  function start() {
    left = minutes * 60;
    if (cue) try { audio ??= new AudioContext(); } catch { /* no sound on this phone */ } // phones only allow sound from a tap
    running = true;
    clearInterval(timer);
    timer = setInterval(() => {
      left -= 1;
      if (left <= 0) { ring(); finish(); }
    }, 1000);
  }
  function stopTimer() {
    clearInterval(timer);
    running = false;
  }
  function finish() {
    stopTimer();
    goto(`/better-man/tools/${encodeURIComponent(tool.id)}/after${from}`);
  }
  const clock = $derived(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
  onDestroy(() => clearInterval(timer));
</script>

<svelte:head><title>{tool.name} · Tools</title></svelte:head>

<HelpLink />
<LookPage>
<main class="player" data-screen-code="BM-36">
  <div class="top">
    <h1>{tool.name}</h1>
    {#if running}<button type="button" class="lk-btn sm ghost" onclick={stopTimer}>Stop</button>{/if}
  </div>
  <p class="lede">{tool.how}</p>
  {#if tool.breathing}<p class="safety" role="note">{BETTER_MAN_TOOLS.dizzinessLine}</p>{/if}

  <ol class="steps">
    {#each tool.steps as s, i (i)}<li>{s}</li>{/each}
  </ol>

  <section class="panel" aria-label="Time">
    <fieldset class="hold" disabled={!ready}>
    {#if running}
      <p class="clock" aria-live="off">{clock}</p>
      <button type="button" class="lk-btn wide" onclick={finish}>Finish</button>
    {:else}
      <div class="row" role="group" aria-label="How long, in minutes">
        {#each TOOL_MINUTES as m (m)}
          <button type="button" class="lk-btn sm ghost" aria-pressed={minutes === m} onclick={() => (minutes = m)}>{m} min</button>
        {/each}
      </div>
      {#if !calm}<label class="cue"><input type="checkbox" bind:checked={cue} /> Buzz and a soft sound when time is up</label>{/if}
      <button type="button" class="lk-btn wide" onclick={start}>Start ({minutes} min)</button>
      <button type="button" class="lk-btn ghost wide" onclick={finish}>I've done it</button>
    {/if}
    <ReadAloud lines={[tool.name, tool.how, ...tool.steps]} label="Read the steps aloud" />
    </fieldset>
  </section>

  {#if makesPlan(tool.id)}<a class="lk-btn ghost wide" href="/better-man/plans/new">Make it a Plan</a>{/if}
  <p class="meta">{BETTER_MAN_TOOLS.notHelpLine}</p>
  <p class="meta">No clinician has signed off these steps yet.</p>
  <p class="links"><a href="/better-man/tools/{encodeURIComponent(tool.id)}/evidence{from}">Evidence and source</a> <a href="/better-man/tools">All tools</a></p>
</main>
</LookPage>

<style>
  .cue { display: flex; align-items: center; gap: 8px; min-height: 48px; }
  .cue input { width: 24px; height: 24px; accent-color: var(--t-ink); }
  .hold { display: contents; } /* one switch for every button here; adds nothing to the layout */
  .player { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .lede { margin: 0; }
  .safety { margin: 0; font-weight: 700; }
  .steps { margin: 0; padding-left: 22px; display: flex; flex-direction: column; gap: 8px; font-size: calc(17px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .clock { margin: 0; font-size: calc(32px * var(--lk-a)); font-weight: 700; text-align: center; font-variant-numeric: tabular-nums; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .lk-btn[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
