<!-- G119 (docs/design/fire-2026-12-25; operator, 26 Dec: "Please use your discernment ... what to keep a card on"): his one moment keeps its card -->
<!-- N99 The walk-out. F22 (22 Dec 2026): right after he joins and has met his avatar, once. A quiet celebration: no sound plays, so there is no mute
     control to pretend with. The name and face are the signed-in man's own, from the server; a name in the address is never read. Skip is
     always there. Arriving from Help (?from=help) shows no fanfare, only the way back to the numbers. Nothing stored. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { loadWelcome } from '$lib/welcome-client';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';

  const copy = ONBOARDING_P2.n99;
  const fromHelp = $derived(page.url.searchParams.get('from') === 'help');
  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading'), handle = $state(''), face = $state(''), aims = $state('');
  let head = $state<HTMLElement>();
  async function load() {
    view = 'loading';
    try {
      const r = await fetch('/api/me', { signal: AbortSignal.timeout(12_000) });
      if (!r.ok) { view = 'error'; return; }
      const me = (await r.json()) as { signedIn?: boolean; handle?: string; avatarRecipe?: Record<string, number> }; // it says signedIn: false, never a 401
      handle = me.handle ?? '';
      face = presetSrc(me.avatarRecipe ?? null) ?? stockAvatar(handle); // the one he picked, as on Home
      view = me.signedIn && handle ? 'ok' : 'signed_out';
      if (view === 'ok') {
        await tick(); head?.focus(); // so it is read out
        // L1115: only if he lets other men see it; no answer, no line
        void loadWelcome(fetch, '?only=card').then((w) => { if (w.state === 'ok') aims = w.card.towards; }).catch(() => {});
      }
    } catch { view = 'error'; }
  }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="walkout lk-open" data-screen-code="N99" data-from-help={fromHelp ? 'true' : 'false'} data-state={view}>
    <div class="top-bar">
      <a class="skip" href="/?screen=home" data-sveltekit-reload data-action="n99.skip">{copy.skipLabel}</a>
    </div>

    {#if fromHelp}
      <section class="stage">
        <h1>{copy.title}</h1>
        <p class="body">{copy.fromHelpNotice}</p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
        <a class="lk-btn ghost wide" href="/?screen=home" data-sveltekit-reload>Go to Majita when ready</a>
      </section>
    {:else if view === 'ok'}
      <section class="stage">
        <img class="face" src={face} alt="" width="96" height="96" />
        <h1 bind:this={head} tabindex="-1">{copy.cheerLine.replace('{handle}', handle)}</h1>
        <p class="body">{copy.subLine}</p>
        {#if aims}<p class="body" data-towards>{aims}</p>{/if}
        <a class="lk-btn wide" href="/welcome/card" data-action="n99.firstStep">{copy.firstStepLabel}</a>
        <a class="lk-btn ghost wide" href="/welcome/customise" data-action="n99.customise">Make it work better for me</a>
        <a class="lk-btn ghost wide" href="/welcome/tour" data-action="n99.tour">Show me around</a>
      </section>
    {:else}
      <h1>{copy.title}</h1>
      <PageState state={view} what="your name" retry={load} />
    {/if}
  </main>
</LookPage>

<style>
  .walkout { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-bar { display: flex; justify-content: flex-end; }
  .skip { min-height: 48px; padding: 0 8px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(15px * var(--lk-a)); text-decoration: underline; }
  .stage { padding: 24px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; }
  .stage h1 { overflow-wrap: anywhere; }
  .face { border-radius: 50%; background: var(--t-wash); animation: in 500ms ease-out both; }
  @keyframes in { from { transform: scale(0.6); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .face { animation: none; } }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
</style>
