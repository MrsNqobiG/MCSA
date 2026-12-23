<!-- PF-05 How Man Power works (first drafted by Gemini, batch 09; recovered 23 Dec 2026, G45). The rules of the 612 list.
     Nothing in the app awards Man Power, so the page says so first and shows no balance. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';

  let { data } = $props();
  let speaking = $state(false);
  let said = $state('');
  const NOW = 'Man Power is not working yet. Nothing you do earns it today. These are the planned rules.';
  const USE = "Its only use is your share of your Fireside's challenge score. It never expires. It can't be bought, spent or given away.";
  function read() {
    speaking = speakLines([NOW, ...data.earns.map((e) => e.name + ', ' + e.points + '. ' + e.detail), 'At most ' + data.dailyCap + ' a day.', 'These never earn it: ' + data.never.join(', ') + '.', USE], loadAccess(), { lang: 'en', userContent: false }).ok;
    said = speaking ? '' : "This phone can't read aloud.";
  }
  function stop() { stopSpeaking(); speaking = false; }
  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>How Man Power works · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="how" data-screen-code="PF-05">
    <h1>How Man Power works</h1>
    <p class="lede" data-not-built><strong>Man Power is not working yet.</strong> Nothing you do earns it today. These are the planned rules.</p>
    <button type="button" class="lk-btn ghost wide" onclick={speaking ? stop : read}>{speaking ? 'Stop reading' : 'Read this aloud'}</button>
    <p role="status">{said}</p>
    <section aria-labelledby="pf05-earn">
      <h2 id="pf05-earn">What will earn it</h2>
      <p>Each kind counts once a day, up to {data.dailyCap} a day. You choose whether to switch it on.</p>
      <ul>{#each data.earns as e (e.name)}<li><strong>{e.name}: {e.points}</strong><br />{e.detail}</li>{/each}</ul>
    </section>
    <section aria-labelledby="pf05-never">
      <h2 id="pf05-never">What never earns it</h2>
      <ul>{#each data.never as n (n)}<li>{n}</li>{/each}</ul>
    </section>
    <section aria-labelledby="pf05-use"><h2 id="pf05-use">What it is for</h2><p>{USE}</p></section>
    <p><a class="back" href="/better-man/man-power/terms">Man Power terms</a></p>
    <p><a class="back" href="/?screen=profile">Back to my profile</a></p>
  </main>
</LookPage>

<style>
  .how { display: flex; flex-direction: column; gap: var(--rel-md); }
  ul { margin: 6px 0 0; padding-left: 20px; }
  li { margin: 8px 0; }
  section { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  section p { margin: 6px 0 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
