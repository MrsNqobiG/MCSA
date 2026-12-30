<svelte:options css="injected" />
<script lang="ts">
  // X-05 (F211, F258): connected, but nothing gets through. It stands inside a waiting line and speaks after five seconds; the page
  // itself gives up after its own time limit. For a wait on the network only: what comes from the phone says nothing about signal.
  let slow = $state(false);
  $effect(() => { const t = setTimeout(() => { slow = true; }, 5000); return () => clearTimeout(t); });
</script>

{#if slow}<span class="slow">Your connection is slow or stuck. We're still trying. Help opens without it.</span>{/if}

<style>.slow { display: block; margin-top: 8px; }</style>
