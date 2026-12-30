<!-- ON-15 Your first crew. F8 (22 Dec 2026). What a crew is, asked when he first wants one; every way in leads to a real page. G108 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
</script>

<svelte:head><title>Your first crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="first-crew lk-open" data-screen-code="ON-15">
    <h1>Your first crew</h1>
    <section class="panel" aria-labelledby="on15-w">
      <h2 id="on15-w">What a crew is</h2>
      <ul class="rules"><li>Up to 8 men with one theme in common.</li><li>One huddle a week, in writing.</li><li>One small goal a week, for everyone.</li><li>You can leave any time, and nobody is told.</li></ul>
    </section>
    <a class="lk-btn wide" href="/crews/join">Match me</a>
    <div class="links"><a class="go" href="/crews/browse">See open crews or use a code</a><a class="go" href="/?screen=home">Later</a></div>
    <p class="panel">{CREWS_COMMUNITY.crews.privacyNote}</p>
  </main>
</LookPage>

<style>
  .first-crew { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  /* what he says yes to is the strong thing on the page: large lines with a thin line between them */
  .rules { margin: 0; padding: 0; list-style: none; }
  .rules li { padding: 12px 0; font: 500 min(calc(23px * var(--lk-a)), 11.5vw) / 1.2 var(--lk-display); font-synthesis: none; overflow-wrap: anywhere; }
  .rules li + li { border-top: 1px solid var(--lk-hair); }
  .links { display: flex; flex-wrap: wrap; gap: 0 24px; }
  .go { min-width: 48px; min-height: 48px; display: inline-flex; align-items: center; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-decoration: underline; text-underline-offset: 3px; }
</style>
