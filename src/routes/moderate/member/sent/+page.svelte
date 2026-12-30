<!-- MD-10 (L1154): after a warning. Its own page, so a reload never sends it twice. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
</script>

<svelte:head><title>Warning sent · Moderation</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-10">
    <h1>Warning sent</h1>
    <p role="status">It is in his Staff notices. What he wrote stays up, and the report is closed.</p>
    <p><a class="lk-btn wide" href="/moderate" data-sveltekit-reload>Back to reports</a></p>
  </main>
</LookPage>
