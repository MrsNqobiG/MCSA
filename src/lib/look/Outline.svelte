<!-- R2: how every icon is drawn: one stroke width, outline, elements and never raw HTML. Always aria-hidden: the control around it carries the words. -->
<script>
  /** @type {{ shapes?: Array<[string, Record<string, string | number>]>, size?: number, filled?: boolean }} */
  let { shapes = [], size = 22, filled = false } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} fill-opacity={filled ? 0.16 : undefined} stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{#each shapes as [tag, attrs]}<svelte:element this={tag} {...attrs} />{/each}</svg>
