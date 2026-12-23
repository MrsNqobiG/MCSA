<!-- MS-12 Mute (wording first drafted by Gemini, batch 08; recovered 23 Dec 2026, G49). There is no mute on the server, so there is
     no button: Gemini's page kept a pretend mute that changed nothing. It says what works today and what mute will do. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Mute · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="mute" data-screen-code="MS-12">
    <h1>Mute</h1>
    <p class="lede">You can't mute a man yet. This page says what you can do today.</p>
    <section class="panel" aria-labelledby="ms12-now">
      <h2 id="ms12-now">What you can do now</h2>
      <p>You don't have to answer. He can't see when you've read his message.</p>
      <p>Blocking stops direct messages between you, both ways. He isn't told.</p>
      <p><a class="back" href="/settings/messages-privacy">Who can message you</a></p>
      <p><a class="back" href="/settings/blocked">Your blocked list</a></p>
    </section>
    <section class="panel" aria-labelledby="ms12-later">
      <h2 id="ms12-later">What mute will do</h2>
      <p>You'd stop getting alerts from him, everywhere in the app. You could unmute him at any time, and he would never be told.</p>
    </section>
    <p><a class="back" href="/worried">If you're worried about him</a></p>
    <p><a class="back" href="/?screen=dms">Back to messages</a></p>
  </main>
</LookPage>

<style>
  .mute { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
