<!-- K1: the "more" actions on a post, a room, a message, as a phone action sheet: it rises from the bottom within thumb
     reach (Bits UI Dialog: focus trap, Escape, outside tap, focus back to the button). A `danger` item (report, block,
     delete) is set apart by weight, an icon and its place at the end, not colour alone. Every item names its action. -->
<script>
  import { Dialog } from 'bits-ui';
  import Icon from '../Icon.svelte';
  /** @typedef {{ label: string, icon?: string, danger?: boolean, disabled?: boolean, onselect: () => void } | 'sep'} Item */
  /** @type {{ label: string, items: Item[], icon?: string, cancel?: string }} */
  let { label, items, icon = 'ellipsis', cancel = 'Cancel' } = $props();
  let open = $state(false);
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger class="lk-ibtn flat" aria-label={label} data-kit="menu"><Icon name={icon} size={20} /></Dialog.Trigger>
  <Dialog.Portal>
    <div class="phone lk lk-layer">
      <Dialog.Overlay class="lk-scrimbg" />
      <Dialog.Content class="lk-sheet lk-actions">
        <Dialog.Title class="lk-label">{label}</Dialog.Title>
        <div class="lk-rows">
          {#each items as it, i (i)}
            {#if it === 'sep'}<hr />
            {:else}
              <button class="lk-row" class:danger={it.danger} disabled={it.disabled} onclick={() => { open = false; it.onselect(); }}>
                {#if it.icon}<span class="lead" aria-hidden="true"><Icon name={it.icon} size={20} /></span>{/if}<span class="tx"><b>{it.label}</b></span>
              </button>
            {/if}
          {/each}
        </div>
        <Dialog.Close class="lk-btn ghost wide">{cancel}</Dialog.Close>
      </Dialog.Content>
    </div>
  </Dialog.Portal>
</Dialog.Root>
