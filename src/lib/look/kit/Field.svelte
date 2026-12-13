<!-- K1: a labelled text field. Label always visible; hint and error tied to the input for screen readers; the error is
     said in words beside an ember rule (never colour alone). Works with Superforms' $errors and with a plain form. -->
<script>
  /** @type {{ value?: string, label: string, name: string, type?: string, hint?: string, error?: string | string[], multiline?: boolean, autocomplete?: import('svelte/elements').FullAutoFill, maxlength?: number, required?: boolean }} */
  let { value = $bindable(''), label, name, type = 'text', hint, error, multiline = false, autocomplete = 'off', maxlength, required = false } = $props();
  const id = $props.id();
  const err = $derived(Array.isArray(error) ? error[0] : error);
  const described = $derived(err || hint ? `${id}-h` : undefined);
</script>

<div class="lk-field" data-kit="field">
  <label class="lab" for={id}>{label}</label>
  {#if multiline}
    <textarea {id} {name} bind:value {maxlength} {required} aria-invalid={err ? 'true' : undefined} aria-describedby={described}></textarea>
  {:else}
    <input {id} {name} {type} bind:value {autocomplete} {maxlength} {required} aria-invalid={err ? 'true' : undefined} aria-describedby={described} />
  {/if}
  {#if err}<span class="err" id="{id}-h" role="alert">{err}</span>{:else if hint}<span class="hint" id="{id}-h">{hint}</span>{/if}
</div>
