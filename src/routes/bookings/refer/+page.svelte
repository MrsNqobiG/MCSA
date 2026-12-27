<!-- N110 Refer a brother to this professional (first drafted by Gemini, batch 02; recovered 24 Dec 2026, G51). The operator
     decided men can refer; whether a member's referral breaks the council rules on touting is still a lawyer's question, so
     nothing can be sent and the page has no share button. Gemini's also said "ready to share" when he cancelled. The example
     card is made up: a real professional's name is not used while the question is open. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Refer a brother · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="N110">
    <h1>Refer a brother</h1>
    <p class="lede">You can't send a professional's card from the app yet. A lawyer has to check the rules on referrals first.</p>
    <section class="panel" aria-labelledby="n110-now">
      <h2 id="n110-now">What you can do now</h2>
      <p>Tell him about MCSA in your own words. Every verified professional is listed in the app.</p>
      <a class="ghost" href="/?screen=experts">See the professionals</a>
      <p>If he needs someone right now, show him the help page. It needs no account.</p>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
    </section>
    <section class="panel" aria-labelledby="n110-later" data-not-built>
      <h2 id="n110-later">What the card will say</h2>
      <p class="lk-label demo-chip">Example, not a real person</p>
      <p><strong>Pro_demo</strong><br />Counsellor · Verified<br />English, isiZulu</p>
      <p>Nothing on it would say that you know them, or that you've had a session.</p>
    </section>
    <p><a class="back" href="/bookings">My bookings</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
