<!-- PR-20 Ask an expert inbox. Layout A, One list, picked by the operator on 24 Dec from three variations (G61). Every question
     is made up: no question can be sent yet, so there is no Answer button. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Questions for you · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="PR-20">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Questions for you</h1>
    <p class="lede">These questions are made up. Men can't send questions yet, so there is nothing to answer.</p>
    <section class="panel" aria-labelledby="pr20-wait">
      <h2 id="pr20-wait">Waiting</h2>
      <ul>
        <li><span><strong>Money and debt</strong><br /><small>Asked yesterday, 16:10</small></span><b class="late">Overdue</b></li>
        <li><span><strong>Fatherhood</strong><br /><small>Asked today, 08:20</small></span><b>Due 17:00</b></li>
        <li><span><strong>Sleep</strong><br /><small>Any professional may answer</small></span><b>Due tomorrow</b></li>
      </ul>
    </section>
    <section class="panel" aria-labelledby="pr20-done">
      <h2 id="pr20-done">Answered</h2>
      <ul><li><span><strong>Work stress</strong><br /><small>You answered on Monday</small></span><b>Done</b></li></ul>
    </section>
    <p>When this works, the most urgent question comes first. A man can have three questions open at once, each to a different kind of professional.</p>
    <p class="small">Your answers will be kept as a record. For how long is still a question for the lawyer.</p>
    <p><a class="back" href="/expert/sessions" data-sveltekit-reload>Your sessions</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere; }
  h2, .panel p, ul, ol { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  ul { list-style: none; padding: 0; }
  li { min-height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; }
  li + li { border-top: 1px solid var(--lk-hair); }
  small { color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); }
  b { flex: none; font-size: calc(13.5px * var(--lk-a)); }
  .late { padding: 4px 8px; border-radius: var(--lk-radius-btn); background: var(--t-text); color: var(--t-surface); }
</style>
