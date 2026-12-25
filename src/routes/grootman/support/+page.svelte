<!-- GM-30 My support (F161): what holds the grootman up. The outside line is not set up, and it says so. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Support for you · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="sup" data-screen-code="GM-30">
  <h1>Support for you</h1>
  {#if !data.his}
    <p role="status">This page is for a man who walks with others as their grootman. You don't, for now.</p>
    <p><a href="/settings/contact">Write to the team</a></p>
  {:else}
    <p>You look out for your men. This is for you.</p>
    <section class="lk-card lk-pad" aria-labelledby="su-t">
      <h2 id="su-t">Talk to the team</h2>
      <p>About a man, about you, or about how it is going. A person reads it and answers here. It is not watched live.</p>
      <a class="lk-btn wide" href="/settings/contact?about=grootman">Write to the team</a>
    </section>
    <section class="lk-card lk-pad" aria-labelledby="su-h">
      <h2 id="su-h">When it sits heavy on you</h2>
      <p>The help numbers are for you too, not only for your men.</p>
      <a class="lk-btn wide ghost" href="/grootman/heavy">That was heavy: talk it through</a>
      <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help options</a>
      <a class="lk-btn wide ghost" href="/ask-expert">Ask a professional</a>
    </section>
    {#if data.huddle}
      <section class="lk-card lk-pad" aria-labelledby="su-g">
        <h2 id="su-g">Other grootmen</h2>
        <p>Men who carry the same thing you do. No names of the men you walk with.</p>
        <a class="lk-btn wide ghost" href="/grootman/huddle">Open the grootmen's huddle</a>
      </section>
    {/if}
    <section class="lk-card lk-pad" aria-labelledby="su-b">
      <h2 id="su-b">You may rest</h2>
      <p>No reason needed. The team hears first, so your men are not left alone.</p>
      <a class="lk-btn wide ghost" href="/grootman/break">Take a break</a>
      <p><a href="/grootman/step-back">Step back for good</a></p>
    </section>
    <section aria-labelledby="su-n">
      <h2 id="su-n">Not set up yet</h2>
      <ul>
        <li>A support line outside MCSA, only for the men who carry others. When it opens, we won't be told that you used it.</li>
      </ul>
    </section>
    <p><a href="/grootman">Your men</a></p>
  {/if}
</main>
</LookPage>

<style>
  .sup { display: flex; flex-direction: column; gap: 16px; }
  section, h2 { margin: 0; }
  section { display: flex; flex-direction: column; gap: 10px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 8px; }
</style>
