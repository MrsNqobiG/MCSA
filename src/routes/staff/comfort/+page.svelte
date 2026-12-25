<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<!-- X-37 Make it work for me (F224). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Make it work for you</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="X-37">
  <h1>Make it work for you</h1>
  <p>All of this is up to you, and you can change it at any time.</p>
  <h2>Easier to read or hear</h2>
  <p>Bigger words, light or dark, stronger contrast, more space, less movement. It stays on this phone or laptop, and nobody is told.</p>
  <a class="back" href="/access">Change how it looks and reads</a>
  {#if data.alerts}
    <h2>Phone alerts</h2>
    <p>Choose which of your own phones ring when you are on call.</p>
    <a class="back" href="/expert/alerts">Phone alerts</a>
  {/if}
  <h2>Language</h2>
  <p>The pages for people who work here are in English only for now.</p>
  <a class="back" href={data.desk}>Skip for now, or done: go to your desk</a>
</main>
