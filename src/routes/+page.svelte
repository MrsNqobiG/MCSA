<script lang="ts">
  import MockupApp from '$lib/MockupApp.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Men's Conference SA</title><meta name="description" content="A brotherhood for South African men, 18 and over: a place to belong, to grow, and to find real human help when it counts. You never need your real name." /></svelte:head>

{#key `${data.startScreen}|${data.startOverlay}|${data.dmUnlocked}|${data.startMan}`}
  <MockupApp startScreen={data.startScreen} startOverlay={data.startOverlay} dmUnlocked={data.dmUnlocked} rallyTiming={data.rallyTiming} startMan={data.startMan} demo={data.demo} />
{/key}
