<!-- PF-05 How Man Power works. F9 (22 Dec 2026). Every number comes from config/man-power.v0.json, the one the server counts with. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { MAN_POWER as M } from '$lib/challenges-client';

  let speaking = $state(false), cannot = $state(false);
  const lines = [M.what, ...M.kinds.map((k) => `${k.how}. ${k.points}.`), `Each counts once a day, so ${M.dayMax} a day at most.`, M.notYet, M.never, M.keeps];
  function read() { speaking = speakLines(lines, loadAccess(), { lang: 'en', userContent: false }).ok; cannot = !speaking; }
  function stop() { stopSpeaking(); speaking = false; }
  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>How Man Power works · Men's Conference SA</title><meta name="description" content="How Man Power is earned and what it is used for. It is optional and free, and each kind of action counts once a day." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9" data-screen-code="PF-05">
    <h1>How Man Power works</h1>
    <p class="lede">{M.what}</p>
    <button type="button" class="lk-btn ghost wide" onclick={speaking ? stop : read}>{speaking ? 'Stop reading' : 'Read it to me'}</button>
    <p class="small" role="status">{cannot ? "This phone can't read it out." : ''}</p>
    <section class="panel" aria-labelledby="pf5-e"><h2 id="pf5-e">How you earn it</h2>
      <ul class="rules">{#each M.kinds as k (k.id)}<li>{k.how}: <strong>{k.points}</strong></li>{/each}</ul>
      <p>Each counts once a day, so {M.dayMax} a day at most.</p><p>{M.notYet}</p>
    </section>
    <section class="panel" aria-labelledby="pf5-n"><h2 id="pf5-n">What never earns it</h2><p>{M.never}</p></section>
    <section class="panel" aria-labelledby="pf5-k"><h2 id="pf5-k">What happens to it</h2><p>{M.keeps}</p><p>Only you can see your total.</p></section>
    <a class="lk-btn ghost wide" href="/better-man/man-power/terms">The terms</a>
    <p class="small"><a href="/profile/man-power">Back to my Man Power</a></p>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .rules { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  .small { font-size: calc(14px * var(--lk-a)); }
</style>
