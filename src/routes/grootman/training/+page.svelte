<!-- N54 Training with GM-07, GM-08 the check, and GM-27 the rules (from Gemini; G59). No module is written: a clinician signs the
     content first. Gemini's let him mark all five "Completed" himself; the list says a person assesses it. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import { MODULES, RULES } from '$lib/grootman-demo.js';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let done = $state(false);
  onMount(() => { ready = true; });
  let answer = $state('');
</script>

<svelte:head><title>Grootman training · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="N54">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Training and rules</h1>
    <p class="lede">Every grootman trains before he's matched. The lessons aren't written yet.</p>
    <section class="panel" aria-labelledby="gm27-rules" data-screen-code="GM-27">
      <h2 id="gm27-rules">The rules</h2>
      <ul>{#each RULES as r (r)}<li>{r}</li>{/each}</ul>
    </section>
    <section class="panel" aria-labelledby="n54-mods">
      <h2 id="n54-mods">What you'll learn</h2>
      <ol>{#each MODULES as m (m)}<li>{m}</li>{/each}</ol>
      <p class="small">A clinician has to sign the lessons before anyone uses them.</p>
    </section>
    <section class="panel" aria-labelledby="gm08-check" data-screen-code="GM-08">
      <h2 id="gm08-check">The check</h2>
      {#if done}
        <div role="status"><p><strong>This is a demo, so nobody will read your answer.</strong> When it's real, the coordinator will read it. No computer marks it.</p></div>
        <button type="button" class="lk-btn ghost wide" onclick={() => (done = false)}>Change my answer</button>
      {:else}
        <label>A man misses two check-ins in a row. What do you do?<textarea rows="4" maxlength="500" bind:value={answer}></textarea></label>
        <button type="button" class="lk-btn wide" class:off={!answer.trim()} disabled={!ready || !answer.trim()} onclick={() => (done = true)}>Try the check</button>
        <p class="small">Write a line to carry on.</p>
      {/if}
    </section>
    <p><a class="back" href="/grootman/become">Become a grootman</a></p>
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
