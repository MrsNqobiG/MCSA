<!-- MS-09 Read receipts (first drafted by Gemini, batch 08; recovered 23 Dec 2026, G45). No switch: dm.ts records when a
     message is read, uses it only for his own unread marks, and never returns it to the other man. A switch would do nothing. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Read receipts · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="receipts" data-screen-code="MS-09">
    <h1>Read receipts</h1>
    <p class="lede"><strong>He can't see when you've read his message.</strong> You can't see when he's read yours.</p>
    <section aria-labelledby="ms09-keep"><h2 id="ms09-keep">What we keep</h2><p>We save the time you opened a message, so your own list can show which chats are unread. The app doesn't show that time to anyone.</p></section>
    <section aria-labelledby="ms09-later" data-not-built><h2 id="ms09-later">Not built yet</h2><p>The plan is a switch that works both ways: you would each see it only if you both have it on. Until then there is nothing to switch.</p></section>
    <p><a class="back" href="/settings/messages-privacy">Messages and privacy</a></p>
    <p><a class="back" href="/?screen=dms">Back to messages</a></p>
  </main>
</LookPage>

<style>
  .receipts { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  section p { margin: 6px 0 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
