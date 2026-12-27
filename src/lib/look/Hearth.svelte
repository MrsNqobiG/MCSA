<!-- L1505: the fire at the head of a crew's own pages, in the same pool of light Home's fire stands in: it fades out
     inside this box on every side, so there is no edge in either theme. Decoration: every meaning is also in words on the page. -->
<script>
  import Flame from './Flame.svelte';
  /** @type {{ level?: number }} */
  let { level = 0.72 } = $props();
</script>

<div class="hearth"><Flame {level}/></div>

<style>
  .hearth { --h: 148px; --fire-h: 118px; --fire-y: 16%; position: relative; height: var(--h); margin: 0 -22px;
    background: radial-gradient(200px 44px at 50% 70%, color-mix(in srgb, var(--z-glow) 70%, transparent), color-mix(in srgb, var(--z-glow) 26%, transparent) 48%, transparent); }
</style>
