<!-- GM-01 Become a grootman, with GM-02 the application and GM-04/GM-05 what happens next (from Gemini; G59). Gemini's said
     "Application saved for human review" with nothing behind it. Nothing here is sent or kept. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import Choices from '$lib/components/Choices.svelte';
  import { THEMES, LANGUAGES } from '$lib/grootman-demo.js';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let done = $state(false);
  onMount(() => { ready = true; });
  let themes = $state<string[]>([]);
  let languages = $state<string[]>([]);
  let why = $state('');
</script>

<svelte:head><title>Become a grootman · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="GM-01">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Become a grootman</h1>
    <p class="lede">A grootman is an older brother who listens, shares his story and points a man to help.</p>
    <section class="panel" aria-labelledby="gm01-is">
      <h2 id="gm01-is">What it asks of you</h2>
      <ul>
        <li>Three months as an active member, and one brother or staff member who vouches for you.</li>
        <li>Two references, which the coordinator checks before you're matched with anyone.</li>
        <li>Training before you're matched with anyone.</li>
        <li>An agreement on how you'll treat the men you walk with.</li>
        <li>Regular check-ins with the coordinator.</li>
      </ul>
      <p>You won't be a counsellor or a crisis line. It's a paid role, but the amount isn't set yet.</p>
      <a class="back" href="/grootman/training">See the training and the rules</a>
    </section>
    {#if done}
      <section class="panel" role="status" data-screen-code="GM-04">
        <h2>This is a demo, so nothing was sent</h2>
        <p>Nobody has your application, and this page kept nothing. When it's real, this is what will happen:</p>
        <ol>
          <li>The coordinator reads your application.</li>
          <li>You talk to the coordinator.</li>
          <li>We check who you are. A lawyer still has to say which checks are allowed.</li>
          <li>The coordinator checks your two references. You aren't matched with anyone before that.</li>
          <li>You train, and a person looks at your answers.</li>
        </ol>
        <button type="button" class="lk-btn ghost wide" onclick={() => (done = false)}>Back to the form</button>
      </section>
    {:else}
      <section class="panel" aria-labelledby="gm02-form" data-screen-code="GM-02">
        <h2 id="gm02-form">Your application</h2>
        <p>We never ask about your health here.</p>
        <Choices legend="What do you know about?" name="themes" options={THEMES} many bind:picked={themes} />
        <Choices legend="Which languages do you speak?" name="languages" options={LANGUAGES} many bind:picked={languages} />
        <label>Why do you want to do this?<textarea rows="4" maxlength="500" bind:value={why}></textarea></label>
        <button type="button" class="lk-btn wide" class:off={!themes.length || !languages.length || !why.trim()} disabled={!ready || !themes.length || !languages.length || !why.trim()} onclick={() => (done = true)}>Try the application</button>
        <p class="small">Pick at least one of each and write a line to carry on.</p>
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
