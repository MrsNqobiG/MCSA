<!-- K1: an on/off setting. Bits UI Switch (role="switch", Space/Enter); the whole row is the target, and a word says On
     or Off beside it (never position or colour alone). `name` posts with a plain form. -->
<script>
  import { Switch } from 'bits-ui';
  /** @type {{ checked?: boolean, label: string, detail?: string, name?: string, on?: string, off?: string, disabled?: boolean }} */
  let { checked = $bindable(false), label, detail, name, on = 'On', off = 'Off', disabled = false } = $props();
  const id = $props.id();
</script>

<div class="lk-switch" data-kit="toggle">
  <label class="tx" for={id}><b id="{id}-n">{label}</b>{#if detail}<small id="{id}-d">{detail}</small>{/if}</label>
  <span class="state" aria-hidden="true">{checked ? on : off}</span>
  <Switch.Root {id} bind:checked {name} {disabled} aria-labelledby="{id}-n" aria-describedby={detail ? `${id}-d` : undefined}><Switch.Thumb /></Switch.Root>
</div>
