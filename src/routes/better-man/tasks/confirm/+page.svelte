<!-- BM-32 · Confirm a finished task (setter or co-signer) [D] (Screens List §3; Δ014, Δ061, Δ123). Reviewed and rebuilt from
     Gemini batch 13, 19 Dec 2026. His task and its "done" tick → Confirm / Not yet. Confirming needs a server record of tasks
     set by a pro or grootman, which does not exist yet, so the buttons are shown disabled with the reason, never a fake
     "Confirmed!" (rule: no fake success). The task below is DEMO data. If nobody confirms, staff can confirm after a wait:
     the wait is ⟦OPEN-OPERATOR⟧.
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Confirm a finished task · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="confirm lk-open" data-screen-code="BM-32">
  <p class="lk-label demo-chip" role="note">Demo data</p>
  <h1>Confirm a finished task</h1>
  <section class="panel">
    <p class="meta">Member001_demo ticked this task done</p>
    <p class="task">Take a 15-minute walk without checking work messages</p>
    <div class="row">
      <button type="button" class="lk-btn" disabled aria-describedby="not-connected">Confirm</button>
      <button type="button" class="lk-btn ghost" disabled aria-describedby="not-connected">Not yet</button>
    </div>
    <p id="not-connected" class="notice">You can't confirm a task yet, so these buttons do nothing for now.</p>
  </section>
  <p class="meta">You only hear that a task is done if he chose to let you know. If nobody confirms, staff can confirm it after a wait.</p>
  <p class="links"><a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .confirm { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { margin: 0; }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .task { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); color: var(--t-ink); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row > * { flex: 1 1 120px; width: auto; }
  .row button:disabled { cursor: not-allowed; }
  .notice { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
