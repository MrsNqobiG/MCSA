<!-- G102: Icon.svelte with the base set only, for what a first visit downloads (3 kB less). Every other page uses Icon.svelte. -->
<script>
  import { FIRST } from './icons.first.js';
  import Outline from './Outline.svelte';
  /** @type {{ name: string, size?: number, filled?: boolean }} */
  let { name, size, filled } = $props();
</script>

<Outline shapes={FIRST[name]} {size} {filled} />
