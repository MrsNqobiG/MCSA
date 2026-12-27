<!-- N95 · Challenge in progress (solo) [D] (Screens List §3; Δ008, Δ093, Δ123, Δ131). F16: Start → Done once a day / Not today →
     Leave any time (silent) → when the weeks are up, "You did it." with a win to post or a Plan. Kept encrypted on this phone
     (growth-store.js); log-out wipes it. No ranking, no winner, no Man Power, and a missed day is never counted or shown.
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { dayOf } from '$lib/goals.js';
  import { soloEnds, soloLength, soloPhase, soloStep, type Solo } from '$lib/better-man-tools.js';
  import { changeSolo, loadGrowth } from '$lib/growth-store.js';

  type Act = 'start' | 'done' | 'leave' | 'resume';
  let { data } = $props();
  const ch = $derived(data.challenge);
  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let c = $state<Solo | null>(null);
  let now = $state(Date.now());
  let busy = $state(false);
  let status = $state('');
  const phase = $derived(soloPhase(c, ch, now));
  const doneToday = $derived(!!c?.days.includes(dayOf(now)));
  const ends = $derived(c ? new Date(soloEnds(c, ch) - 1).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' }) : '');
  const days = $derived(c?.days.length ?? 0);

  /** @param {string} id the challenge on the screen; an answer for the one before it is dropped */
  async function load(id: string) {
    now = Date.now();
    try { const x = (await loadGrowth()).solos.find((s) => s.id === id) ?? null; if (id === ch.id) { c = x; view = 'ready'; } } catch { if (id === ch.id) view = 'unavailable'; }
  }
  $effect(() => { const id = ch.id; c = null; status = ''; view = 'loading'; load(id); }); // Back can swap one challenge for another without reopening the page
  onMount(() => {
    const again = () => { if (document.visibilityState === 'visible' && !busy) load(ch.id); }; // past midnight, or changed in another tab
    const midnight = setInterval(() => { if (dayOf(Date.now()) !== dayOf(now)) again(); }, 30000); // reads this phone's clock only
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(midnight); document.removeEventListener('visibilitychange', again); };
  });
  /** said only when it is so: another tab, or midnight, may have changed it first */
  const SAID: Record<Act, [string, () => boolean]> = {
    start: ["You're in. Only this phone knows.", () => phase === 'active'],
    done: ['Counted for today.', () => phase === 'active' && doneToday],
    leave: ['You left quietly. Nobody is told.', () => phase === 'left'],
    resume: ['Back in.', () => phase === 'active']
  };
  async function act(a: Act) {
    if (busy) return;
    busy = true; status = '';
    const id = ch.id;
    try {
      const at = Date.now(), next = await changeSolo(id, (x) => soloStep(x, a, ch, at));
      if (id !== ch.id) { busy = false; return; }
      now = at; c = next; view = 'ready'; await tick();
      status = SAID[a][1]() ? SAID[a][0] : 'This challenge had already changed. This is where it stands now.';
    } catch { status = "Your phone didn't save that. Nothing changed. Try again."; }
    busy = false; await tick(); document.getElementById('solo-said')?.focus();
  }
</script>

<svelte:head><title>{ch.title} · Solo challenge</title></svelte:head>

<HelpLink />
<LookPage>
<main class="solo-ch lk-open" data-screen-code="N95" data-state={view === 'ready' ? phase : view}>
  <h1>{ch.title}</h1>
  <p class="meta">{ch.theme} · {soloLength(ch)}</p>
  <p class="lede">{ch.dailyAction}</p>
  <p id="solo-said" class="status" role="status" aria-live="polite" tabindex="-1">{status}</p>
  {#if view === 'loading'}<p>Opening it on this phone…</p>
  {:else if view === 'unavailable'}<p><StillClearing stores={['mcsa-growth']}>This browser won't let the app keep anything on the phone (private browsing can do this), so a challenge can't be followed here.</StillClearing></p>
  {:else}
  <section class="panel" aria-label="Your challenge">
    {#if phase === 'new'}
      <p>{soloLength(ch)}, one small thing a day. Leave any time.</p>
      <button type="button" class="lk-btn wide" disabled={busy} onclick={() => act('start')}>Start</button>
    {:else if phase === 'over'}
      <h2>{days && !c?.left ? 'You did it.' : 'The time is up.'}</h2>
      {#if days}<p>{days} {days === 1 ? 'day' : 'days'} you showed up.</p>{/if}
      {#if days && !c?.left}
        <button type="button" class="lk-btn wide" onclick={() => goto('/wins/new', { state: { winText: `I finished ${soloLength(ch)} of "${ch.title}".` } })}>Post a win</button>
      {/if}
      <button type="button" class="lk-btn ghost wide" onclick={() => goto('/better-man/plans/new', { state: { planTitle: ch.title } })}>Make it a Plan</button>
      <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => act('start')}>Start again</button>
      {#if days}<p class="meta">Starting again begins a new count.</p>{/if}
    {:else}
      <p class="meta">Days you did it</p>
      <p class="big">{days}</p>
      {#if phase === 'left'}
        <p>You left this challenge. Your days are still here.</p>
        <button type="button" class="lk-btn wide" disabled={busy} onclick={() => act('resume')}>Carry on</button>
      {:else}
        <p class="meta">Runs until {ends}.</p>
        <button type="button" class="lk-btn wide" class:ghost={doneToday} disabled={busy || doneToday} onclick={() => act('done')}>{doneToday ? 'Done today' : 'Done'}</button>
        {#if !doneToday}<button type="button" class="lk-btn ghost wide" onclick={() => (status = 'Not today. Nothing changes.')}>Not today</button>{/if}
        <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => act('leave')}>Leave the challenge</button>
      {/if}
    {/if}
  </section>
  {/if}
  <p class="links"><a href="/better-man/challenges">All challenges</a></p>
</main>
</LookPage>

<style>
  .solo-ch { display: flex; flex-direction: column; gap: var(--rel-md); }
  .lede { margin: 0; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  h2 { margin: 0; font: 500 calc(40px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel .big { font: 500 calc(72px * var(--lk-a)) / 1 var(--lk-display); font-variant-numeric: lining-nums; color: var(--t-ink); }
  .status { min-height: 1.2em; font-weight: 600; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
