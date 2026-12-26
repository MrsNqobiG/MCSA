<!-- MJ-29 How scoring works, as its own page (the sheet on the challenge screens says the same). F9 (22 Dec 2026).
     G109 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MAN_POWER } from '$lib/challenges-client';
</script>

<svelte:head><title>How scoring works · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f9 lk-open" data-screen-code="MJ-29">
    <h1>How scoring works</h1>
    <section class="panel"><p>{MAN_POWER.challenge.scoring}</p></section>
    <a class="lk-btn wide" href="/challenges/walkthrough">Walk me through it</a>
    <a class="lk-btn ghost wide" href="/profile/man-power/how">How Man Power works</a>
    <p class="small"><a href="/challenges">All challenges</a></p>
  </main>
</LookPage>

<style>
  .f9 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(19px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
</style>
