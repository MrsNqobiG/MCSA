<!-- GM-47 Set a task (from Gemini; G59). The operator's fixed list is not written yet, so the examples are the app's own starter
     goals, without the health ones. Gemini's said "Offer sent" and matched his words against a list of clinical terms on the
     phone; both are out. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import Choices from '$lib/components/Choices.svelte';
  import { TASKS } from '$lib/grootman-demo.js';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let done = $state(false);
  onMount(() => { ready = true; });
  let task = $state<string[]>([]);
  let line = $state('');
</script>

<svelte:head><title>Offer a task · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="GM-47">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Offer a task</h1>
    <p class="lede">One small step for a man you walk with. He decides: nothing starts until he accepts, and he can drop it at any time.</p>
    {#if done}
      <section class="panel" role="status">
        <h2>This is a demo, so nothing was sent</h2>
        <p>No man has been offered this. When it's real, he'd see:</p>
        <p><strong>{task[0]}</strong>{#if line.trim()}<br />"{line.trim()}"{/if}</p>
        <p>You'd hear that he finished only if he chooses to tell you.</p>
        <button type="button" class="lk-btn ghost wide" onclick={() => (done = false)}>Change it</button>
      </section>
    {:else}
      <section class="panel" aria-labelledby="gm47-pick">
        <h2 id="gm47-pick">Pick a task</h2>
        <Choices legend="Examples" name="task" options={TASKS} bind:picked={task} />
        <label>Add a line in your own words (optional)<input type="text" maxlength="160" bind:value={line} /></label>
        <p class="small">Tasks are never about his health, medicine or treatment. Those belong with a professional.</p>
        <button type="button" class="lk-btn wide" class:off={!task.length} disabled={!ready || !task.length} onclick={() => (done = true)}>See what he'd get</button>
      </section>
    {/if}
    <p><a class="back" href="/grootman">Your men</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  h2, .panel p, ul, ol { margin: 0; }
  ul, ol { padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .off { opacity: 0.5; } /* G78: only while something is not filled in; a button that waits for the page is never faded */
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
