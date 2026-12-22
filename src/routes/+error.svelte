<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
</script>

<svelte:head><title>Something went wrong</title></svelte:head>

<HelpLink />
<main class="err">
  <h1>{page.status}</h1>
  <p>{page.error?.message ?? 'Something went wrong.'}</p>
  <a href="/" data-sveltekit-reload>Back to the start</a>
</main>

<style>
  .err { max-width: 480px; margin-inline: auto; padding: 24px 16px; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  p { color: var(--muted); margin: 0 0 16px; }
  a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; }
</style>
