<!-- R4: a Best experience photograph. Outside Best experience no photograph is requested: the slot's plain tone shows
     instead (operator 6 Nov). Two paths:
     - `eager` (the page's hero, its largest paint): drawn in the server's HTML as a CSS background that only
       `html:not([data-mode])` turns on (look.css). static/theme-boot.js marks Offline-ready and Battery saver on <html>
       before first paint, and a browser fetches a CSS background only when its rule matches, so no request is made in
       those modes; switching mode removes it at once. static/hero-boot.js asks for it first (Best only), since a
       CSS background is otherwise found late and fetched behind the app's code. It paints with the page, not after the app's code runs (K3: the
       client-only hero held home's LCP at 3.2-4.3 s). With JavaScript off the default mode is Best, so the hero shows.
     - everything else: rendered only once the page runs on his phone and has read his mode, lazy and decoded off the
       main thread, AVIF with a WebP fallback. With JavaScript off: none of these.
     Both are decorative (alt="" / aria-hidden) with a scrim so type on them stays readable in both themes. -->
<script>
  import { onMount } from 'svelte';
  import { photos, markReady } from './mode.svelte.js';
  import { LOOK_VERSION } from './look-version.js';
  onMount(markReady);
  /** @type {{ slot: string, w: number, h: number, eager?: boolean }} */
  let { slot, w, h, eager = false } = $props();
</script>

<svelte:head>{#if eager}<meta name="lk-hero" content={`/look/${slot}.avif?v=${LOOK_VERSION}`} />{/if}</svelte:head>

{#if eager}
  <span class="lk-photo-bg" aria-hidden="true" style={`--lk-avif: url(/look/${slot}.avif?v=${LOOK_VERSION}); --lk-webp: url(/look/${slot}.webp?v=${LOOK_VERSION});`}></span>
  <span class="lk-scrim lk-photo-bg-scrim" aria-hidden="true"></span>
{:else if photos()}
  <picture class="lk-photo">
    <source srcset={`/look/${slot}.avif?v=${LOOK_VERSION}`} type="image/avif" />
    <img src={`/look/${slot}.webp?v=${LOOK_VERSION}`} alt="" width={w} height={h} loading="lazy" decoding="async" />
  </picture>
  <span class="lk-scrim" aria-hidden="true"></span>
{/if}
