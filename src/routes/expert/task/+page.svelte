<!-- PR-50 Set a task (professional). Layout C, See it as he does, picked by the operator on 24 Dec from three variations (G61). His two
     choices are shown as words, not buttons, so nobody taps an answer for him. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  onMount(() => { ready = true; });
  let words = $state('');
  let tried = $state(false);
</script>

<svelte:head><title>Offer a task · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="PR-50">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Offer a task</h1>
    <p class="lede">For a man in your care. He decides: nothing starts until he accepts, and he can drop it at any time.</p>
    <section class="panel" aria-labelledby="pr50-you">
      <h2 id="pr50-you">Your task</h2>
      <label>One small step, in plain words<input type="text" maxlength="160" autocomplete="off" bind:value={words} oninput={() => (tried = false)} /></label>
    </section>
    <section class="panel" aria-labelledby="pr50-him">
      <h2 id="pr50-him">What he will see</h2>
      <p class="card-words">{words.trim() || 'Your task shows here as you type.'}</p>
      <p>From your professional. You can say no, and no reason is needed.</p>
      <p class="small">He gets two buttons: <strong>Accept</strong> and <strong>No thanks</strong>.</p>
    </section>
    <button type="button" class="lk-btn wide" class:off={!words.trim()} disabled={!ready || !words.trim()} onclick={() => (tried = true)}>Try sending it</button>
    <p role="status">{tried ? 'This is a demo, so nothing was sent and no man has this task. Your words are still in the box.' : ''}</p>
    <p class="small">When it works, you hear that he finished only if he chooses to tell you.</p>
    <p><a class="back" href="/expert/sessions" data-sveltekit-reload>Your sessions</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere; }
  h2, .panel p, ul, ol { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .card-words { font: 500 calc(24px * var(--lk-a)) / 1.25 var(--lk-display); }
  .off { opacity: 0.5; } /* G78: only while something is not filled in; a button that waits for the page is never faded */
</style>
