<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
</script>

<svelte:head><title>Something went wrong</title></svelte:head>

<HelpLink />
<!-- X-15: a link that leads nowhere. A page that knows more ("He may have cancelled it") says that under it. No signal needed. -->
<main class="err" data-screen-code="X-15">
  {#if page.status === 404}<h1>We couldn't find that page.</h1>{#if page.error?.message !== 'Not Found'}<p>{page.error?.message}</p>{/if}
  {:else}<h1>{page.status}</h1><p>{page.error?.message}</p>{/if}
  <a href="/" data-sveltekit-reload>Go home</a>
</main>

<style>
  .err { max-width: 480px; margin-inline: auto; padding: 24px 16px; }
  h1 { font-size: 28px; margin: 0 0 6px; }
  p { color: var(--muted); margin: 0 0 16px; }
  a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; }
</style>
