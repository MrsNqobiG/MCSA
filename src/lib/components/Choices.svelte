<!-- A plain list of radio buttons or tick boxes with a legend (G59). Native inputs, so keyboard and TalkBack just work. -->
<script lang="ts">
  let { legend, name, options, picked = $bindable([]), many = false }: { legend: string; name: string; options: readonly string[]; picked?: string[]; many?: boolean } = $props();
</script>

<fieldset>
  <legend>{legend}</legend>
  {#each options as o (o)}
    <label><input type={many ? 'checkbox' : 'radio'} {name} value={o} checked={picked.includes(o)} onchange={(e) => (picked = many ? (e.currentTarget.checked ? [...picked, o] : picked.filter((p) => p !== o)) : [o])} /> <span>{o}</span></label>
  {/each}
</fieldset>

<style>
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  legend { padding: 0 0 4px; font-weight: 700; }
  label { min-height: 48px; display: flex; align-items: center; gap: 12px; }
  input { width: 22px; height: 22px; flex: none; accent-color: var(--w-ember); }
</style>
