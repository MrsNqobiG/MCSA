<!-- N28 Share my details with this professional (first drafted by Gemini, batch 02; recovered 24 Dec 2026, G51). No form:
     nothing on the server can take or withdraw these details, and Gemini's showed a "consent receipt" for details that went
     nowhere. The "today" list is what expertBookings in src/lib/server/bookings.ts returns (guard: recovered-batch-7). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Share my details · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="N28">
    <h1>Share my details</h1>
    <p class="lede">You can book without giving your real name. Sharing it through the app isn't built yet.</p>
    <section class="panel" aria-labelledby="n28-now">
      <h2 id="n28-now">What a professional sees when you book</h2>
      <ul>
        <li>Your username</li>
        <li>Call, video or text</li>
        <li>The day and time you asked for</li>
      </ul>
      <p>The booking doesn't ask why you want to talk. If you message them, they see what you write.</p>
    </section>
    <section class="panel" aria-labelledby="n28-later" data-not-built>
      <h2 id="n28-later">What's planned</h2>
      <p>You could share your name, your area and someone to contact in an emergency. Only the one professional you pick would see them.</p>
      <p>You'd choose each time, you could skip it, and you could stop sharing later.</p>
    </section>
    <p><a class="back" href="/bookings">My bookings</a></p>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p, ul { margin: 0; }
  ul { padding-left: 20px; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
