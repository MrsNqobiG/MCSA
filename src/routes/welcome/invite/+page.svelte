<!-- ON-31 Invite code (first drafted by Gemini, batch 01; recovered 24 Dec 2026, G58). The operator decided on an invite-only
     founding cohort (26 Oct); how an invite is entered is not decided and nothing can check a code, so there is no code box.
     Partners are not named, because none is confirmed in writing. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Joining by invite · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="ON-31">
    <h1>Joining by invite</h1>
    <p class="lede">When MCSA launches, the first men will join by invite. This is a test version, so you don't need one.</p>
    <section class="panel" aria-labelledby="on31-code" data-not-built>
      <h2 id="on31-code">If you were given a code</h2>
      <p>Your invite will be a link that fills in the code for you, or you can type it. Each code will work once.</p>
      <p>The app can't check codes yet, so there is nowhere to type it. Keep it safe.</p>
    </section>
    <section class="panel" aria-labelledby="on31-none">
      <h2 id="on31-none">If you have no code</h2>
      <p>You can carry on now. Help is open to anyone, and it will stay that way after launch.</p>
      <a class="ghost" href="/welcome/age">Carry on</a>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
    </section>
    <p><a class="back" href="/welcome/about">What is MCSA?</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
