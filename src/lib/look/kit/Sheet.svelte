<!-- K1: the app's bottom sheet. layer.js keeps the keyboard in it, closes it on Escape and gives the focus back; a tap beside
     it closes it; the look is ours (kit.css). Title is required: a sheet with no name is a dark room for a screen reader. -->
<script>
  import Icon from '../Icon.svelte';
  import { layer } from './layer.js';
  /** @type {{ open?: boolean, title: string, description?: string, closeLabel?: string, onOpenChange?: (o: boolean) => void, children?: import('svelte').Snippet }} */
  let { open = $bindable(false), title, description, closeLabel = 'Close', onOpenChange, children } = $props();
  const id = $props.id();
  function close() { open = false; onOpenChange?.(false); }
</script>

{#if open}
  <div class="phone lk lk-layer">
    <div class="lk-scrimbg" role="presentation" onclick={close}></div>
    <div class="lk-sheet" data-kit="sheet" role="dialog" aria-modal="true" aria-labelledby="{id}-t" aria-describedby={description ? `${id}-d` : undefined} tabindex="-1" {@attach layer(close, true)}>
      <div class="grip" aria-hidden="true"></div>
      <h2 id="{id}-t">{title}</h2>
      {#if description}<div class="desc" id="{id}-d">{description}</div>{/if}
      <div class="body">{@render children?.()}</div>
      <button type="button" class="lk-ibtn flat close" aria-label={closeLabel} onclick={close}><Icon name="x" size={20} /></button>
    </div>
  </div>
{/if}
