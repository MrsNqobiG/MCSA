<!-- BM-27 Cast a vote and BM-28 Results, on one page (first drafted by Gemini, batch 12; recovered 24 Dec 2026, G58). No vote
     can be counted yet, so there is no ballot: Gemini's said "saved secretly" and kept the vote on his phone. Who may vote,
     how often and the categories are still open (list, BM-27), so none is stated here. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Course awards · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="BM-27">
    <h1>Course awards</h1>
    <p class="lede">Voting isn't built yet, so there is nothing to vote on today.</p>
    <section class="panel" aria-labelledby="bm27-vote" data-not-built>
      <h2 id="bm27-vote">How voting will work</h2>
      <p>You'll vote for a course that helped you. This vote is for courses only, never for brothers.</p>
      <p>You can vote for a course once you've finished it. Voting opens once a year, before the yearly conference.</p>
      <p>Your vote will be secret.</p>
    </section>
    <section class="panel" aria-labelledby="bm28-results" data-screen-code="BM-28" data-not-built>
      <h2 id="bm28-results">Results</h2>
      <p>You'll see the winning course and nothing else: no counts and no list of who came where.</p>
    </section>
    <p><a class="back" href="/better-man/courses">Back to courses</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
