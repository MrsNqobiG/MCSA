<script>
  import { ServerRenderer } from '@json-render/svelte/server';
  import { catalog } from './catalog.js';
  let { spec, components } = $props();
</script>
<ServerRenderer {spec} {components} {catalog} />
