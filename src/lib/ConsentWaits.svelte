<!-- F35: a yes or no still on this phone has no receipt yet. It says "a change", not whose: the queue keeps the owner sealed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { keptByPath } from '$lib/offline-queue.js';
  let waits = $state(false);
  onMount(() => { void keptByPath().then((k: Record<string, number>) => { waits = Boolean(k['/api/consent']); }).catch(() => {}); });
</script>

<p role="status">{#if waits}A change kept on this phone hasn't reached MCSA yet, so the answers here can be out of date. Open the app when you have signal to send it.{/if}</p>
