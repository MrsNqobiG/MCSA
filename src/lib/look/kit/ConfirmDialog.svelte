<!-- K1: a yes-or-no decision. Buttons say the action ("Delete post", "Keep it"), never "OK" (7 Nov: action-named
     buttons). Bits UI AlertDialog: focus starts on the safe choice, Escape and outside tap mean "keep". -->
<script>
  import { AlertDialog } from 'bits-ui';
  /** @type {{ open?: boolean, title: string, description?: string, confirm: string, cancel: string, onconfirm: () => void, children?: import('svelte').Snippet }} */
  let { open = $bindable(false), title, description, confirm, cancel, onconfirm, children } = $props();
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Portal>
    <div class="phone lk lk-layer">
      <AlertDialog.Overlay class="lk-scrimbg" />
      <AlertDialog.Content class="lk-dialog" data-kit="confirm">
        <AlertDialog.Title level={2}>{title}</AlertDialog.Title>
        {#if description}<AlertDialog.Description class="desc">{description}</AlertDialog.Description>{/if}
        {#if children}<div class="body">{@render children()}</div>{/if}
        <div class="acts">
          <AlertDialog.Action class="lk-btn wide" onclick={() => { onconfirm(); open = false; }}>{confirm}</AlertDialog.Action>
          <AlertDialog.Cancel class="lk-btn ghost wide">{cancel}</AlertDialog.Cancel>
        </div>
      </AlertDialog.Content>
    </div>
  </AlertDialog.Portal>
</AlertDialog.Root>
