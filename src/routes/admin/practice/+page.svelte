<script lang="ts">
  import '$lib/plain-page.css';
  import Body from './Body.svelte';
  let { data } = $props();
</script>

<!-- server-only (csr = false): the browser build leaves the body out, it would only be dead weight there -->
{#if import.meta.env.SSR}<Body {data} />{/if}
