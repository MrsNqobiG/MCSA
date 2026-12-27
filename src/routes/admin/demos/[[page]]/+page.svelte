<script lang="ts">
  import DemoScreen from '$lib/demo/DemoScreen.svelte';
  let { data } = $props();
</script>

<DemoScreen {data} />
