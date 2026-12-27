<!-- N94 · Challenge library [D] (Screens List §3; Δ008, Δ093, Δ131). Reviewed from Gemini batch 13, 19 Dec 2026. 2–4 week SOLO
     challenges per theme → Start (N95). No ranking, no winners. Removed on review: the alcohol-free challenge (alcohol wording
     clinician-UNSIGNED, and its progress would be health data in plain phone storage) and a link to a Fireside "leaderboard".
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import { BETTER_MAN_TOOLS, soloLength, soloPhase, type Solo } from '$lib/better-man-tools.js';
  import { loadGrowth } from '$lib/growth-store.js';

  const challenges = BETTER_MAN_TOOLS.soloChallenges;
  let solos = $state<Solo[]>([]);
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  onMount(async () => { try { solos = (await loadGrowth()).solos; view = 'ready'; } catch { view = 'unavailable'; } });
  const GO = { new: ['Have a look', 'at'], active: ['Carry on', 'with'], left: ['Go back', 'to'], over: ['See how it went', 'with'] };
  const phase = (ch: (typeof challenges)[number]) => soloPhase(solos.find((s) => s.id === ch.id), ch, Date.now());
</script>

<svelte:head><title>Solo challenges · Better Man</title></svelte:head>

<HelpLink />
<LookPage>
<main class="solo lk-open" data-screen-code="N94" data-state={view}>
  <h1>Solo challenges</h1>
  <p class="lede">A few weeks, at your own pace. No rankings, no winners, and you can leave any time without anyone knowing.</p>
  {#if view === 'unavailable'}<p><StillClearing stores={['mcsa-growth']}>This browser won't let the app keep anything on the phone (private browsing can do this), so you can read the challenges but not follow one here.</StillClearing></p>{/if}
  <ul class="list" aria-label="Solo challenges">
    {#each challenges as ch (ch.id)}
      <li class="panel">
        <p class="meta">{ch.theme} · {soloLength(ch)}{#if phase(ch) === 'active'}{' · '}<b>You're in this one</b>{/if}</p>
        <h2>{ch.title}</h2>
        <p>{ch.dailyAction}</p>
        <a class="lk-btn sm" href="/better-man/challenges/{encodeURIComponent(ch.id)}">{GO[phase(ch)][0]}<span class="vh"> {GO[phase(ch)][1]} {ch.title}</span></a>
      </li>
    {/each}
  </ul>
  <p class="links"><a href="/better-man/plans">My plans</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .solo { display: flex; flex-direction: column; gap: var(--rel-md); }
  .lede { margin: 0; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
  .panel a { align-self: flex-start; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
