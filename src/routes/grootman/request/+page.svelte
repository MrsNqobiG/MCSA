<!-- A25 (waiting for a match) and GM-10 Match suggestion, from the man's side (from Gemini; G59). Only a theme and a language are
     asked for, never why. Gemini's said "Request saved". Nothing here is sent or kept. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { onMount } from 'svelte';
  import Choices from '$lib/components/Choices.svelte';
  import { THEMES, LANGUAGES } from '$lib/grootman-demo.js';
  let ready = $state(false); // the button waits until it can really answer, so an early tap is never lost in silence
  let done = $state(false);
  onMount(() => { ready = true; });
  let theme = $state<string[]>([]);
  let language = $state<string[]>([]);
</script>

<svelte:head><title>Ask for a grootman · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="GM-10">
    <p class="lk-label demo-chip" role="note">Demo</p>
    <h1>Ask for a grootman</h1>
    <p class="lede">An older brother to walk beside you. He isn't a counsellor, and he sees only what you share.</p>
    {#if done}
      <section class="panel" role="status">
        <h2>This is a demo, so nothing was sent</h2>
        <p>Nobody has your request. You picked {theme[0]} and {language[0]}.</p>
        <p>When it's real, the coordinator will suggest a man and tell you what matched. You say yes, no, or ask for someone else, and you never have to say why.</p>
        <button type="button" class="lk-btn ghost wide" onclick={() => (done = false)}>Change my picks</button>
      </section>
    {:else}
      <section class="panel" aria-labelledby="gm10-pick">
        <h2 id="gm10-pick">What would help?</h2>
        <Choices legend="Theme" name="theme" options={THEMES} bind:picked={theme} />
        <Choices legend="Language" name="language" options={LANGUAGES} bind:picked={language} />
        <button type="button" class="lk-btn wide" class:off={!theme.length || !language.length} disabled={!ready || !theme.length || !language.length} onclick={() => (done = true)}>Try the request</button>
        <p class="small">Pick a theme and a language to carry on. He won't be told why you asked.</p>
      </section>
    {/if}
    <section class="panel" aria-labelledby="gm10-now">
      <h2 id="gm10-now">If you want to talk to someone now</h2>
      <p>A grootman is not for emergencies.</p>
      <a class="back" href="/help" data-sveltekit-reload>Open the help page</a>
      <a class="back" href="/?screen=experts">See the professionals</a>
    </section>
    <p><a class="back" href="/grootman/become">Become a grootman yourself</a></p>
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
