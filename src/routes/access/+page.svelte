<script lang="ts">
  import LookPage from '$lib/look/LookPage.svelte';
  // N31 on its own page (L403): reachable signed out and from the native pages (sign-in, recovery, directory, staff).
  // The help link comes first, as on every native page. The settings are kept on this phone only.
  import HelpLink from '$lib/HelpLink.svelte';
  import AccessSettings from '$lib/AccessSettings.svelte';
  // Done goes back only to a page of ours; from anywhere else it opens the app (L403 review)
  const back = () => {
    let ours = false;
    try { ours = Boolean(document.referrer) && new URL(document.referrer).origin === location.origin; } catch { /* no referrer */ }
    if (ours && history.length > 1) history.back();
    else location.href = '/';
  };
</script>

<svelte:head><title>Accessibility and read-aloud · Men's Conference SA</title><meta name="description" content="Change the text size, contrast, movement and read-aloud settings for Men's Conference SA on this phone." /></svelte:head>

<HelpLink />
<LookPage>
<main class="access-page">
  <AccessSettings onDone={back} />
  <p class="more"><a href="/works-offline.html">What works with no signal</a></p>
</main>
</LookPage>

<style>
  /* U2b: the look comes from the shared page shell (look.css .lk-page) */
  .more a { min-height: 48px; display: inline-flex; align-items: center; }
</style>
