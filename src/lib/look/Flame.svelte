<!-- One fire (docs/design/fire-2026-12-25): the still flame at once, the live one when the page is up and his phone may move
     (fire.js, fetched only then). Decoration: hidden from screen readers. It stands in the nearest positioned element, which
     places it with --fire-x, --fire-y and --fire-h. -->
<script>
  import { onMount } from 'svelte';
  import { moving, photos } from './mode.svelte.js';
  /** @type {{ level?: number }} */
  let { level = 0.8 } = $props();
  let canvas = $state.raw(/** @type {HTMLCanvasElement | undefined} */ (undefined));
  let sky = $state.raw(/** @type {HTMLCanvasElement | undefined} */ (undefined));
  let live = $state(false);
  let fire = $state.raw(/** @type {ReturnType<typeof import('./fire.js').light> | undefined} */ (undefined));
  let ready = $state(false); // the page first, the fire after
  onMount(() => { const later = setTimeout(() => { ready = true; }, 400); return () => clearTimeout(later); });
  $effect(() => {
    if (!ready || !moving() || !canvas) return;
    const at = canvas, sparks = (photos() && sky) || null; // sparks in Best experience only
    /** @type {ReturnType<typeof import('./fire.js').light> | undefined} */ let mine;
    let gone = false;
    import('./fire.js').then((m) => { if (!gone) fire = mine = m.light(at, sparks, (on) => { live = on; }); }).catch(() => {}); // the still flame stays
    return () => { gone = true; mine?.out(); fire = undefined; live = false; };
  });
  $effect(() => fire?.level(level));
  export const spark = () => fire?.spark();
</script>

<span class="fire" aria-hidden="true" data-fire={live ? 'live' : 'still'}>
  <img src="/fire/flame.webp" alt="" width="126" height="160" class:gone={live} draggable="false" />
  <!-- a canvas that has lost its picture can't get it back: each lighting has its own -->
  {#key moving()}<canvas bind:this={canvas} width="126" height="160" class:gone={!live}></canvas>{/key}
</span>
<svg class="logs" viewBox="0 0 116 34" aria-hidden="true"><ellipse cx="58" cy="27" rx="56" ry="7" class="ash" /><path d="M18 26 84 13" class="l1" /><path d="M98 26 32 13" class="l2" /><path d="M34 27h50" class="l3" /></svg>
<canvas class="sky" bind:this={sky} aria-hidden="true"></canvas>

<style>
  .fire { position: absolute; z-index: 2; left: var(--fire-x, 50%); bottom: var(--fire-y, 33%); height: var(--fire-h, calc(var(--h) * 0.74)); aspect-ratio: 126 / 160; translate: -50% 0; pointer-events: none; }
  .fire > * { position: absolute; inset: 0; width: 100%; height: 100%; }
  .gone { visibility: hidden; }
  .logs { position: absolute; z-index: 3; left: var(--fire-x, 50%); bottom: calc(var(--fire-y, 33%) - 5% * var(--fire-sit, 1)); width: 104px; translate: -50% 0; pointer-events: none; }
  .logs path { stroke-width: 10; stroke-linecap: round; stroke: var(--w-copper-deep); }
  .logs .l1 { stroke: color-mix(in srgb, var(--z-ember-text) 40%, var(--z-ink)); } .logs .l2 { stroke: color-mix(in srgb, var(--z-ember-text) 54%, var(--z-ink)); } .logs .l3 { stroke: color-mix(in srgb, var(--z-ember-text) 28%, var(--z-ink)); }
  .ash { fill: color-mix(in srgb, var(--z-ink) 60%, transparent); }
  .sky { position: absolute; z-index: 20; inset: -60px 0 0; width: 100%; height: calc(100% + 60px); pointer-events: none; }
</style>
