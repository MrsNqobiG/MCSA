<!-- GM-15 Crews I guide, with GM-16 the huddle and GM-28 awards (from Gemini; G59). One made-up crew. Gemini's moved men between
     crews and shared an award card; nothing on the server does that, so those are out. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Crews you guide · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="GM-15">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Crews you guide</h1>
    <p class="lede">You keep a crew's weekly huddle steady. This crew is made up.</p>
    <section class="panel" aria-labelledby="gm15-crew">
      <h2 id="gm15-crew">Saturday Dads (example)</h2>
      <p>Fatherhood · English · Saturdays at 09:00<br />You are the backup guide.</p>
    </section>
    <section class="panel" aria-labelledby="gm16-huddle" data-screen-code="GM-16">
      <h2 id="gm16-huddle">Running the huddle</h2>
      <p>Open with three questions:</p>
      <ol><li>How was your week?</li><li>One win?</li><li>What's your next small step?</li></ol>
      <p>Then look at the crew's goal together. Talk only about what got done, never who fell behind.</p>
      <p>You're a guide, not a counsellor. If something heavy comes up, point him to Help.</p>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
    </section>
    <section class="panel" aria-labelledby="gm28-award" data-screen-code="GM-28">
      <h2 id="gm28-award">Your award</h2>
      <p>Every grootman gets one, and there's no winner. Your men will suggest it in private.</p>
      <p>Example: <strong>Most likely to ball hard</strong></p>
      <p class="small">Suggestions can't be sent yet.</p>
    </section>
    <p><a class="back" href="/grootman">Your men</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  h2, .panel p, ul, ol { margin: 0; }
  ul, ol { padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
