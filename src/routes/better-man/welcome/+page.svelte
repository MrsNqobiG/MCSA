<!-- BM-01 · First visit: what Better Man is [P] (Screens List §3). Reviewed from Gemini batch 12, 19 Dec 2026.
     One plain "seen" flag on this phone (nothing about him; log-out wipes it); read-aloud; no Man Power pitch.
     Course → L1, Plan → N92, Later → N114. -->
<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { BM01_SEEN_KEY } from '$lib/better-man-core.js';

  const volProps = { name: 'volume-2', size: 18 };
  const lines = [
    'Learn something. Put it to work. Look back.',
    'Your Plans and your journal stay on this phone, encrypted. Nobody else reads them.',
    'Help is always one tap away.'
  ];

  let speaking = $state(false);

  onMount(() => {
    try {
      localStorage.setItem(BM01_SEEN_KEY, '1');
    } catch {
      // Ignore blocked storage
    }
  });

  function readAloud() {
    const res = speakLines(lines, loadAccess(), { lang: 'en', userContent: false });
    speaking = res.ok;
  }

  function stopRead() {
    stopSpeaking();
    speaking = false;
  }

  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>What Better Man is · Men's Conference SA</title><meta name="description" content="What Better Man is: learn something, put it to work, look back. Your plans and journal stay on your phone, encrypted." /></svelte:head>

<HelpLink />
<LookPage>
  <main class="bm-welcome" data-screen-code="BM-01">
    <h1>Learn something. Put it to work. Look back.</h1>

    <section class="panel">
      <p class="body">{lines[1]}</p>
      <p class="body"><strong>{lines[2]}</strong></p>

      <button type="button" class="lk-btn ghost wide" onclick={readAloud}>
        <Icon {...volProps}/> <span>Read aloud</span>
      </button>
      {#if speaking}
        <button type="button" class="lk-btn ghost wide" onclick={stopRead}>Stop reading</button>
      {/if}
    </section>

    <div class="acts">
      <a class="lk-btn wide" href="/better-man/courses">Show me a course</a>
      <a class="lk-btn ghost wide" href="/better-man/plans/new">Start a small Plan</a>
      <a class="lk-btn ghost wide" href="/better-man">Later</a>
    </div>
  </main>
</LookPage>

<style>
  .bm-welcome { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
