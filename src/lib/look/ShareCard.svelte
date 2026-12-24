<!-- F108 (HP-30): the link under words a man chose to share: to Help, or to the tool he used. Nothing shows for no mark or an unknown one.
     Help opens with a full page load, as every road to Help does. -->
<script lang="ts">
  import { cardLink } from '$lib/share-card.js';
  let { card }: { card?: string | null } = $props();
  const link = $derived(cardLink(card));
</script>

{#if link}<a class="lk-btn ghost sm share-card" href={link.href} data-share-card={link.help ? 'help' : 'tool'} data-sveltekit-reload={link.help ? '' : undefined}>{link.label}</a>{/if}

<style>
  .share-card { margin-top: 6px; align-self: flex-start; text-decoration: underline; overflow-wrap: anywhere; text-align: left; height: auto; padding-block: 8px; }
</style>
