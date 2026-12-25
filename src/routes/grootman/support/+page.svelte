<!-- GM-30 My support with GM-34 Take a break and GM-35 Step back (from Gemini; G59). Gemini's said "Break mode on" and "Done
     quietly" with nothing behind them. What to do when a man is in danger stays on /help (Crisis builder). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import Choices from '$lib/components/Choices.svelte';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let done = $state(false);
  onMount(() => { ready = true; });
  let choice = $state<string[]>([]);
  const BREAK = 'Take a break';
  const STEP = 'Step back for good';
</script>

<svelte:head><title>Support for grootmen · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="GM-30">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Support for you</h1>
    <p class="lede">You look after men. Someone should look after you too.</p>
    <section class="panel" aria-labelledby="gm30-talk">
      <h2 id="gm30-talk">If something was heavy</h2>
      <p>You don't have to carry it alone, and talking it through is always your choice.</p>
      <a class="lk-btn wide" href="/?screen=experts">See the professionals</a>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
      <p class="small">There's no coordinator to message in the app yet.</p>
    </section>
    <section class="panel" aria-labelledby="gm34-break" data-screen-code="GM-34">
      <h2 id="gm34-break">Pause or stop</h2>
      {#if done}
        <div role="status">
          <p><strong>This is a demo, so nothing has changed.</strong> Your men haven't been told anything.</p>
          {#if choice[0] === BREAK}<p>When it's real, they'll hear only this: "He's taking a break. The team will look after you."</p>
          {:else}<p>When it's real, the coordinator will hand over each man first, so nobody is left without someone to ask. You'll have time to undo it.</p>{/if}
        </div>
        <button type="button" class="lk-btn ghost wide" onclick={() => (done = false)}>Go back</button>
      {:else}
        <Choices legend="What do you need?" name="pause" options={[BREAK, STEP]} bind:picked={choice} />
        <button type="button" class="lk-btn wide" class:off={!choice.length} disabled={!ready || !choice.length} onclick={() => (done = true)}>See what would happen</button>
      {/if}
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
  .off { opacity: 0.5; } /* G78: only while something is not filled in; a button that waits for the page is never faded */
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
