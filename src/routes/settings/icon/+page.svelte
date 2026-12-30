<!-- ST-24 Choose an app icon (F396). A phone can't change the icon of an app that is already on it, so the plain one is a second way to add MCSA. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
</script>

<svelte:head><title>Choose an app icon · Settings</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="ST-24">
  <h1>Choose an app icon</h1>
  <p>This is what somebody sees on your phone before the app is opened.</p>
  <ul class="rows">
    <li><img src="/icons/icon-192.png" alt="A pale ring on dark brown" width="72" height="72" /><b>MCSA</b><span>The usual one. The name under it says MCSA.</span><a class="back" href="/welcome/install">Use this</a></li>
    <li><img src="/icons/plain-192.png" alt="Three pale lines on dark brown" width="72" height="72" /><b>My Week</b><span>The plain one. Nothing in the name or the picture points to MCSA.</span><a class="back" href="/settings/icon/plain" data-sveltekit-reload>Use the plain one</a></li>
  </ul>
  <h2>What it can't do</h2>
  <p>It hides the name on the home screen only. Whoever opens it sees MCSA, and your phone's list of open apps can show the page you were on.</p>
  <p>Whether it works the same on every phone is not tested yet.</p>
  <a class="back" href="/settings/shared-phone">Shared phone check-up</a>
</main>

<style>
  img { border-radius: 16px; }
</style>
