<!-- R4: a Best experience photograph. Outside Best experience this renders NOTHING (no element, so no request): the
     slot's plain tone shows instead (operator 6 Nov). Never in the server's HTML either: the server cannot know his mode,
     so a photograph appears only once the page runs on his phone and has read it. With JavaScript off: no photographs.
     In Best: AVIF with a WebP fallback, sized for its slot; lazy and decoded off the main thread, except an `eager`
     hero, which is fetched first (fetchpriority high: it is the page's largest paint, K2 Lighthouse);
     decorative (alt=""), and a scrim so type on it stays readable in both themes. -->
<script>
  import { onMount } from 'svelte';
  import { photos, markReady } from './mode.svelte.js';
  import { LOOK_VERSION } from './look-version.js';
  onMount(markReady);
  /** @type {{ slot: string, w: number, h: number, eager?: boolean }} */
  let { slot, w, h, eager = false } = $props();
</script>

{#if photos()}
  <picture class="lk-photo">
    <source srcset={`/look/${slot}.avif?v=${LOOK_VERSION}`} type="image/avif" />
    <img src={`/look/${slot}.webp?v=${LOOK_VERSION}`} alt="" width={w} height={h} loading={eager ? 'eager' : 'lazy'} fetchpriority={eager ? 'high' : 'auto'} decoding={eager ? 'auto' : 'async'} />
  </picture>
  <span class="lk-scrim" aria-hidden="true"></span>
{/if}
