<!-- K1: a yes-or-no decision. Buttons say the action ("Delete post", "Keep it"), never "OK" (7 Nov: action-named
     buttons). The focus starts on the box, so its question is read first; Escape means "keep"; a tap beside it does nothing. -->
<script>
  import { layer } from './layer.js';
  /** @type {{ open?: boolean, title: string, description?: string, confirm: string, cancel: string, onconfirm: () => void, children?: import('svelte').Snippet }} */
  let { open = $bindable(false), title, description, confirm, cancel, onconfirm, children } = $props();
  const id = $props.id();
  const close = () => { open = false; };
</script>

{#if open}
  <div class="phone lk lk-layer">
    <div class="lk-scrimbg"></div>
    <div class="lk-dialog" data-kit="confirm" role="alertdialog" aria-modal="true" aria-labelledby="{id}-t" aria-describedby={description ? `${id}-d` : undefined} tabindex="-1" {@attach layer(close)}>
      <h2 id="{id}-t">{title}</h2>
      {#if description}<div class="desc" id="{id}-d">{description}</div>{/if}
      {#if children}<div class="body">{@render children()}</div>{/if}
      <div class="acts">
        <button type="button" class="lk-btn wide" onclick={() => { onconfirm(); open = false; }}>{confirm}</button>
        <button type="button" class="lk-btn ghost wide" onclick={close}>{cancel}</button>
      </div>
    </div>
  </div>
{/if}
