<!-- K1: an on/off setting: a button with role="switch" (Space or Enter); the whole row is the target, and a word says On or
     Off beside it (never position or colour alone). It cannot be pressed until the page's code runs (F99): before that a
     press changed nothing, and the man could not tell. -->
<script>
  import { onMount } from 'svelte';
  /** @type {{ checked?: boolean, label: string, detail?: string, on?: string, off?: string, disabled?: boolean }} */
  let { checked = $bindable(false), label, detail, on = 'On', off = 'Off', disabled = false } = $props();
  const id = $props.id();
  const how = $derived(checked ? 'checked' : 'unchecked');
  let live = $state(false);
  onMount(() => { live = true; });
</script>

<div class="lk-switch" data-kit="toggle">
  <label class="tx" for={id}><b id="{id}-n">{label}</b>{#if detail}<small id="{id}-d">{detail}</small>{/if}</label>
  <span class="state" aria-hidden="true">{checked ? on : off}</span>
  <button type="button" {id} role="switch" aria-checked={checked} data-state={how} data-switch-root disabled={disabled || !live} aria-labelledby="{id}-n" aria-describedby={detail ? `${id}-d` : undefined} onclick={() => { checked = !checked; }}><span data-switch-thumb data-state={how}></span></button>
</div>
