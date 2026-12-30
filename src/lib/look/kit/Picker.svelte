<!-- K1: choose one from a list (language, cost, a time). On a phone the best picker is the phone's own: a native
     <select> opens the system wheel or list, is read correctly by TalkBack, costs no JavaScript and posts with a plain
     form (works before the app's code loads). Our look on the closed control; a visible label always. -->
<script>
  import Icon from '../Icon.svelte';
  /** @type {{ value?: string, label: string, name?: string, placeholder?: string, hint?: string, error?: string, items: { value: string, label: string }[], required?: boolean }} */
  let { value = $bindable(''), label, name, placeholder = 'Choose one', hint, error, items, required = false } = $props();
  const id = $props.id();
  // F76: the control is a real <select>, so he can pick before this code arrives. When it does arrive, keep what he
  // picked instead of putting the list back to where the server drew it (the F72 fault, here for every page that uses this).
  if (typeof document !== 'undefined') {
    const picked = /** @type {HTMLSelectElement | null} */ (document.getElementById(id))?.value;
    if (picked && picked !== value) value = picked;
  }
</script>

<div class="lk-field" data-kit="picker">
  <label class="lab" for={id}>{label}</label>
  <div class="lk-select-wrap">
    <select {id} {name} {required} bind:value class="lk-select" class:empty={!value} aria-invalid={error ? 'true' : undefined} aria-describedby={hint || error ? `${id}-h` : undefined}>
      <option value="" disabled={required}>{placeholder}</option>
      {#each items as it (it.value)}<option value={it.value}>{it.label}</option>{/each}
    </select>
    <span class="chev" aria-hidden="true"><Icon name="chevron-down" size={18} /></span>
  </div>
  {#if error}<span class="err" id="{id}-h" role="alert">{error}</span>{:else if hint}<span class="hint" id="{id}-h">{hint}</span>{/if}
</div>
