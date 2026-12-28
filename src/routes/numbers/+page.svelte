<!-- N77 Methodology and disclosure policy (F242). Anyone, signed in or not. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>How our numbers are made · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="nums" data-screen-code="N77">
  <h1>How our numbers are made</h1>
  <p>A number can give a man away when only a few men are in it. These are the rules we keep before anybody outside the team sees one.</p>

  <h2>The rules</h2>
  <ul>
    <li><b>Totals only.</b> Never a name, never what a man wrote.</li>
    <li><b>Too few men, no number.</b> We say it is not shown, and we don't say how close it was. "Not shown" can also mean none.</li>
    <li><b>Mostly one man, no number.</b> If most of a total in our report comes from one man, it is not shown.</li>
    <li><b>No working it out.</b> If a part of a total is hidden, we hide what would give it away too.</li>
    <li><b>Two people agree.</b> One admin prepares a report and a different one must agree to it.</li>
  </ul>

  <h2>What we count</h2>
  <section data-count="map">
    <h3>The Majita map</h3>
    <p>How many men checked in today, per province. Only men who said yes are in it. A province shows from {data.map} men, rounded to the nearest {data.step}. It never shows how a man felt.</p>
  </section>
  <section data-count="sessions">
    <h3>After a session</h3>
    <p>A man may say how it went, or skip it. Answers are counted in groups of {data.group} men, so one man's answer is hard to pick out.</p>
  </section>
  <section data-count="report">
    <h3>The report on how we step in</h3>
    <p>Reports, warnings, bans, second looks, and how often men asked for or deleted their data, for three months at a time. Nobody is asked for a yes here, because it holds only totals. A number shows from {data.report}.</p>
    <p class="links"><a href="/transparency">What we made public</a></p>
  </section>

  <section data-count="people">
    <h3>What men did with other people</h3>
    <p>How many men asked for a session, had one, got a grootman, did a task with him or were at a crew huddle, for three months at a time. Only men who switched on "Research" in Privacy are in it. Each man counts once, and we round down to the ten below, so nobody can count men one by one.</p>
    <p class="links"><a href="/indicators">What men did</a></p>
  </section>

  <h2>What a number can't tell you</h2>
  <ul>
    <li>When two numbers move together, it does not prove that one causes the other.</li>
    <li>Men choose to join and to answer. They don't stand for all men in South Africa.</li>
    <li>How long men stay in the app is not what we measure ourselves by.</li>
  </ul>

  <h2>Where these rules don't hold</h2>
  <p>The count under a post, such as Respect, is the real count. Everybody who can read the post sees it.</p>
  <p>Staff see more exact numbers for their work, such as how many reports wait. Those stay inside the team.</p>
  <p>These rules are ours. A lawyer and a clinician still have to check them.</p>
  <p class="links"><a href="/?screen=popia">Privacy notice</a> <a href="/settings/contact">Ask us about it</a> <a href="/settings/about">About MCSA</a></p>
</main>
</LookPage>

<style>
  .nums { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  h2 { margin: 12px 0 0; }
  h3 { margin: 0 0 6px; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  section { padding: 0 0 14px; margin: 0; border-bottom: 1px solid var(--t-line); display: flex; flex-direction: column; gap: 6px; }
  ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 10px; }
  .links { display: flex; flex-direction: column; }
  .links a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
