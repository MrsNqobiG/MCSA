<!-- K1: the app's bottom sheet. Bits UI Dialog gives focus trap, Escape, outside tap and the screen-reader dialog role;
     the look is ours (kit.css). Title is required: a sheet with no name is a dark room for a screen reader. -->
<script>
  import { Dialog } from 'bits-ui';
  import Icon from '../Icon.svelte';
  /** @type {{ open?: boolean, title: string, description?: string, closeLabel?: string, onOpenChange?: (o: boolean) => void, children?: import('svelte').Snippet }} */
  let { open = $bindable(false), title, description, closeLabel = 'Close', onOpenChange, children } = $props();
</script>

<Dialog.Root bind:open {onOpenChange}>
  <Dialog.Portal>
    <div class="phone lk lk-layer">
      <Dialog.Overlay class="lk-scrimbg" />
      <Dialog.Content class="lk-sheet" data-kit="sheet">
        <div class="grip" aria-hidden="true"></div>
        <Dialog.Title level={2}>{title}</Dialog.Title>
        {#if description}<Dialog.Description class="desc">{description}</Dialog.Description>{/if}
        <div class="body">{@render children?.()}</div>
        <Dialog.Close class="lk-ibtn flat close" aria-label={closeLabel}><Icon name="x" size={20} /></Dialog.Close>
      </Dialog.Content>
    </div>
  </Dialog.Portal>
</Dialog.Root>
