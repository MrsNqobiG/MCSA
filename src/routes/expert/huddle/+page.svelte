<script lang="ts">
  import StaffHuddle from '$lib/look/StaffHuddle.svelte';
  let { data, form } = $props();
</script>

<StaffHuddle {data} {form} />
