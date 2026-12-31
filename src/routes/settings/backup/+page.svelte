<!-- ST-16 Back up my journal and goals (heading and trade-off first drafted by Gemini, batch 10; recovered 22 Dec 2026, G34).
     There is no backup service, so there is no switch: the page says what would be lost and points to the real export. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Back up my journal and goals · Settings</title><meta name="description" content="There is no backup of your journal and goals yet. What removes them from your phone, and how to keep a copy yourself." /></svelte:head>

<HelpLink />
<LookPage>
  <main class="backup" data-screen-code="ST-16">
    <h1>Back up my journal and goals</h1>
    <p class="lede"><strong>There is no backup yet.</strong> Your journal and goals are only on this phone. Lose or reset the phone and they're gone.</p>

    <section class="panel" aria-labelledby="st16-gone">
      <h2 id="st16-gone">What removes them</h2>
      <ul>
        <li>Logging out, or deleting your account.</li>
        <li>Clearing this browser's data.</li>
        <li>Losing or resetting the phone.</li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="st16-copy">
      <h2 id="st16-copy">Keep a copy yourself</h2>
      <p>You can export your journal to a file. The file is plain text: anyone who opens it can read it, so keep it somewhere private.</p>
      <a class="lk-btn wide" href="/journal">Open my journal to export</a>
      <p>Goals can't be exported yet.</p>
    </section>

    <p>A goal you shared with your grootman is also kept by MCSA, so he can see it.</p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .backup { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
