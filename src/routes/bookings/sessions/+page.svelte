<!-- HP-24 Your free sessions, ST-20 Sponsor code and HP-25 Waitlist on one page (layout first drafted by Gemini, batches 02
     and 11; recovered 24 Dec 2026, G51). No code checker, session count or waitlist exists on the server, so there is no code
     box and no "Join": Gemini's kept a code on the phone and said "accepted", and put him on a list nobody held. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Your free sessions · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="HP-24">
    <h1>Your free sessions</h1>
    <p class="lede">Sessions with our verified professionals are free to you. The app takes no payments.</p>
    <section class="panel" aria-labelledby="s-now">
      <h2 id="s-now">How it works today</h2>
      <p>Pick a professional and ask for a time. You can have three requests waiting at once.</p>
      <p>Nobody counts your sessions yet, so there is no number to show here.</p>
      <a class="primary" href="/?screen=experts">Find a professional</a>
    </section>
    <section class="panel" aria-labelledby="s-code" data-screen-code="ST-20" data-not-built>
      <h2 id="s-code">Got a code from work or a sponsor?</h2>
      <p>Codes aren't working yet, so there's nowhere to type one. Keep yours safe. You don't need a code to book.</p>
      <p>When they work, your sponsor will never learn that you joined. They'll only see totals for groups of 10 or more.</p>
    </section>
    <section class="panel" aria-labelledby="s-wait" data-screen-code="HP-25" data-not-built>
      <h2 id="s-wait">If the free sessions run out</h2>
      <p>The plan is three free sessions a year for each man, if sponsors fund them, and a waitlist when they run out. Nobody is counting yet, and there's no waitlist to join.</p>
      <p>Crisis help will never be limited.</p>
      <a class="back" href="/directory">Free services near you</a>
      <a class="back" href="/ask-expert">Ask an expert</a>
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
