<!-- ST-06 Messages and privacy (first drafted by Gemini, batch 10; recovered 23 Dec 2026, G45). Gemini's switches saved only
     on the phone while the server ignored them, so there are none: each part says what the app does today, from
     src/lib/server/dm.ts, posts.ts and wire.js, and links to the controls that are real. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Messages and privacy · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="mp" data-screen-code="ST-06">
    <h1>Messages and privacy</h1>
    <p class="lede">Who can reach you, and what other men can see.</p>
    <section aria-labelledby="st06-who">
      <h2 id="st06-who">Who can message you</h2>
      <p>A man who has posted in a room where you have posted too. He needs at least {data.minPosts} posts of his own first.</p>
      <p>Experts and moderators can't start a chat with you. They can only answer one you started.</p>
      <p><a class="back" href="/settings/blocked">Men you've blocked</a></p>
    </section>
    <section aria-labelledby="st06-read">
      <h2 id="st06-read">Who can read your messages</h2>
      <p>You and the man you're talking to. No screen in the app shows them to anyone else. They are kept on our server, not only on your phone.</p>
      <p><a class="back" href="/messages/read-receipts">Read receipts</a></p>
    </section>
    <section aria-labelledby="st06-mood"><h2 id="st06-mood">Your check-ins</h2><p>Other men can't see how you checked in.</p></section>
    <section aria-labelledby="st06-counts" data-not-built><h2 id="st06-counts">Reaction counts</h2><p>Men who see your post also see how many gave it Respect or Solidarity. You can't hide that yet.</p></section>
    <p><a class="back" href="/settings/notifications">Notifications</a></p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .mp { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  section p { margin: 6px 0 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
