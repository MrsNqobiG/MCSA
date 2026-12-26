<script lang="ts">
  import { onMount } from 'svelte';
  import MockupApp from '$lib/MockupApp.svelte';
  import { seenHere } from '$lib/private-wipe.js';
  let { data } = $props();
  onMount(() => seenHere); // F280: as he leaves for another page without a reload, that page knows whose it is (+layout.svelte does it for a page opened by itself)
</script>

<svelte:head><title>Men's Conference SA</title><meta name="description" content="A brotherhood for South African men, 18 and over: a place to belong, to grow, and to find real human help when it counts. You never need your real name." /></svelte:head>

{#key `${data.startScreen}|${data.startOverlay}|${data.dmUnlocked}|${data.startMan}`}
  <MockupApp startScreen={data.startScreen} startOverlay={data.startOverlay} dmUnlocked={data.dmUnlocked} rallyTiming={data.rallyTiming} startMan={data.startMan} />
{/key}
