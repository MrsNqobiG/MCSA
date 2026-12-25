<!-- MJ-14 "I'm worried about him" (Batch 06/08, reviewed 19 Dec 2026). Crisis-adjacent, so plain: no kit, no kasi
     voice, system fonts, help link first and outside the main element. Honest state: there is no care-team route for a worry yet
     (no server endpoint exists, and a worry must never go into the abuse/report queue — two queues, CLAUDE.md §8 M6),
     so this page sends nothing and says so. It only points to the help numbers on /help. Gemini's version claimed a
     clinician on an on-call rota would claim the flag, showed a "sent" state for a request that went nowhere, and used
     the Crisis team's numbers component and a /help/someone-else route that does not exist — all removed. Nothing here
     decides anything about him. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
</script>

<svelte:head><title>Worried about a brother · Men's Conference SA</title><meta name="description" content="Worried about a brother? Where to find the help numbers if he might be in danger right now." /></svelte:head>

<HelpLink/>
<main class="help-plain" data-plain="" data-screen-code="MJ-14" data-connected="false">
  <h1>Worried about a brother?</h1>
  <p class="lead">Thank you for looking out for him.</p>

  <section class="danger-box" aria-labelledby="mj14-danger-h">
    <h2 id="mj14-danger-h">If he might be in danger right now</h2>
    <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
  </section>

  <section class="panel" aria-labelledby="mj14-send-h">
    <h2 id="mj14-send-h">Telling our team</h2>
    <p class="note" role="status">This is not connected yet. Nothing on this page is sent to anyone, and nobody is told you looked.</p>
    <p class="note">Please don't use Report for this. Report is only for rule breaks.</p>
  </section>

  <a class="btn" href="/?screen=home">Back to Majita</a>
</main>

<style>
  .help-plain { font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; color: var(--t-text, var(--ink)); background: var(--t-page, var(--paper)); display: flex; flex-direction: column; gap: 18px; }
  h1 { margin: 8px 0 0; font-size: calc(26px * var(--access-text, 1)); line-height: 1.15; }
  h2 { margin: 0; font-size: calc(18px * var(--access-text, 1)); line-height: 1.3; }
  .lead { margin: 0; font-size: calc(15px * var(--access-text, 1)); line-height: 1.5; }
  .note { margin: 0; font-size: calc(15px * var(--access-text, 1)); line-height: 1.45; }
  .danger-box { padding: 16px; border: 2px solid var(--t-text, var(--ink)); border-radius: 3px; background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 16px; border: 1.5px solid var(--t-line, var(--line)); border-radius: 3px; background: var(--t-surface); display: flex; flex-direction: column; gap: 12px; }
  .help-out { margin: 0; }
  .help-out a, .btn { min-height: 52px; padding: 12px 16px; border: 1.5px solid var(--t-text, var(--ink)); border-radius: 3px; background: var(--t-surface); color: var(--t-text, var(--ink)); font-size: calc(15.5px * var(--access-text, 1)); font-weight: 700; text-decoration: none; display: flex; align-items: center; justify-content: center; text-align: center; }
  .help-out a { background: var(--t-text, var(--ink)); color: var(--t-surface); }
</style>
