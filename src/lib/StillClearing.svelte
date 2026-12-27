<svelte:options css="injected" />
<!-- L1118: the reason a page can't open what he keeps here: the last log-out is still being finished, or else the words inside. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { STILL_CLEARING, stillClearing } from './still-clearing.js';
  let { stores, children }: { stores: string[]; children: Snippet } = $props();
  const owed = $derived(stillClearing(...stores)); // looked at once, as the page finds the store shut
</script>

{#if owed}{STILL_CLEARING}{:else}{@render children()}{/if}
