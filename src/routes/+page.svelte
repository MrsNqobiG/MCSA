<script lang="ts">
  import MockupApp from '$lib/MockupApp.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Men's Conference SA</title></svelte:head>

{#key `${data.startScreen}|${data.startOverlay}|${data.dmUnlocked}|${data.startMan}`}
  <MockupApp startScreen={data.startScreen} startOverlay={data.startOverlay} dmUnlocked={data.dmUnlocked} rallyTiming={data.rallyTiming} startMan={data.startMan} demo={data.demo} />
{/key}
