<script lang="ts">
  // A7 Crisis routing — copy verbatim from docs/extracted/screens/A7-crisis-routing.html.
  // Crisis surfaces stay plain — no kasi voice here (CLAUDE.md §2).
  // Every intent leads to the numbers; the buttons are plain links that work without JS.
</script>

<svelte:head><title>What do you need right now?</title></svelte:head>

<div class="crisis">
  <h1>What do you need right now?</h1>

  <a class="intent" href="/help" data-sveltekit-reload>Talk to a human now</a>
  <a class="intent" href="/help" data-sveltekit-reload>Text instead of calling</a>
  <a class="intent urgent" href="/help" data-sveltekit-reload>I'm not safe right now</a>
  <a class="intent" href="/help" data-sveltekit-reload>Someone else is in danger</a>

  <a class="back" href="/">Go back</a>
</div>

<style>
  .crisis {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 6vh;
  }
  h1 {
    font-size: 24px;
    line-height: 1.15;
    margin: 0 0 10px;
  }
  .intent {
    display: flex;
    align-items: center;
    min-height: 56px;
    padding: 0 16px;
    background: var(--white);
    border: 1px solid var(--wash);
    border-radius: 14px;
    color: var(--ink);
    font-weight: 650;
    text-decoration: none;
  }
  .intent.urgent {
    border: 1.5px solid var(--ink);
  }
  .back {
    margin-top: 14px;
    color: var(--muted);
    text-decoration: none;
    min-height: 48px;
    display: flex;
    align-items: center;
  }
</style>
