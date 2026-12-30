<script lang="ts">
  import StaffLayout from '$lib/StaffLayout.svelte';
  let { data, children } = $props();
</script>

<StaffLayout {data} {children} />
