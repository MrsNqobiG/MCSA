<!-- PF-03 My Man Power. F9 (22 Dec 2026): real, /api/man-power. Only he sees it. Off: only the switch and what it is. No level, no
     ladder, nothing to spend it on.
     G109 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { Sheet, Toggle } from '$lib/look/kit/index.js';
  import { challengeWhyNot, loadManPower, MAN_POWER as M, switchManPower } from '$lib/challenges-client';

  let got = $state<Awaited<ReturnType<typeof loadManPower>> | null>(null);
  const mp = $derived(got?.state === 'ok' ? got.manPower : null);
  let asking = $state(false), busy = $state(false), error = $state(''), justOn = $state(false);
  async function load() { got = null; got = await loadManPower(fetch); }
  /** in place, so the switch he just used keeps the focus */
  async function fresh() { const r = await loadManPower(fetch); if (r.state === 'ok') got = r; else await load(); }
  onMount(() => { void load(); });
  async function turn(to: { on: true } | { on: false; keep: boolean }) {
    if (busy) return;
    busy = true; error = '';
    const r = await switchManPower(fetch, to);
    if (r.ok) { asking = false; justOn = to.on; await fresh(); } else error = challengeWhyNot('That was not saved.', r.reason);
    busy = false;
  }
  const day = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<svelte:head><title>My Man Power · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-screen-code="PF-03" data-state={got?.state ?? 'loading'} data-on={mp?.on}>
    <h1>My Man Power</h1>
    {#if mp}
      {#if mp.on}
        <section class="panel" aria-labelledby="pf3-t"><h2 id="pf3-t">Your total</h2><p class="big" data-total={mp.total}>{mp.total}</p><p>{M.private}</p>{#if mp.todayFull}<p>That's today's Man Power. More tomorrow.</p>{/if}</section>
        {#if justOn}<section class="panel" role="status"><p>Man Power is on. Want a quick look at how challenges work?</p><a class="lk-btn wide" href="/challenges/walkthrough">Walk me through it</a></section>{/if}
        <section class="panel" aria-labelledby="pf3-r"><h2 id="pf3-r">What you earned</h2>
          <ul class="list">{#each mp.recent as r (r.day + r.did)}<li><strong>+{r.points}</strong> for {r.did}<br><span class="small">{day(r.day)}</span></li>{:else}<li>Nothing yet. It comes from things you do, once each a day.</li>{/each}</ul>
        </section>
      {/if}
      <section class="panel" aria-labelledby="pf3-w"><h2 id="pf3-w">What it is for</h2><p>{M.what}</p><p>{M.keeps}</p></section>
      <section class="panel" aria-label="Man Power switch">
        <Toggle label="Man Power" detail={mp.on ? 'On. What you do can earn it.' : mp.paused ? 'Off. What you earned is kept for you.' : 'Off. Nothing is counted.'} disabled={busy} bind:checked={() => mp.on, (v) => { if (v) void turn({ on: true }); else { error = ''; asking = true; } }}/>
        {#if error && !asking}<p class="err" role="alert">{error}</p>{/if}
      </section>
      <a class="lk-btn ghost wide" href="/profile/man-power/how">How it works</a>
      {#if mp.on}<a class="lk-btn ghost wide" href="/challenges">Fireside challenges</a>{/if}
    {:else}{#if got?.state === 'members_only'}<p class="panel" role="status">This part is for members. Your staff account doesn't use it.</p>{:else}<PageState state={got?.state ?? 'loading'} what="your Man Power" retry={load}/>{/if}{/if}
    <p class="small"><a href="/?screen=profile">Back to my profile</a></p>
  </main>
</LookPage>
<Sheet bind:open={asking} title="Switch Man Power off?" description="Keep what you have for later, or clear it. Cleared Man Power can't come back.">
  {#if error}<p class="err" role="alert">{error}</p>{/if}
  <button type="button" class="lk-btn wide" disabled={busy} onclick={() => turn({ on: false, keep: true })}>Switch off and keep it</button>
  <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={() => turn({ on: false, keep: false })}>Switch off and clear it</button>
  <button type="button" class="lk-btn ghost wide" onclick={() => (asking = false)}>Leave it on</button>
</Sheet>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .panel .big { font: 500 calc(52px * var(--lk-a)) / 1 var(--lk-display); }
  .list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
  .small { font-size: calc(14px * var(--lk-a)); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
</style>
