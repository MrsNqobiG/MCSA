<svelte:options css="injected" />
<!-- The rally's picture (operator, 25 Dec 2026: docs/design/fire-2026-12-25, "Check-in and rally"): one man, and beside him only men
     who really stood with him, up to what fits. The viewer's own man walks in when `stood` turns true, and the caller turns it
     true only after the server has said yes. Decoration: the words beside it say the same.
     Best experience (operator, 25 Dec, later: "no avatars"): two photographs instead. The second is fetched only once he stands, and
     fades in then. A photograph is a scene: it never claims to show the men who stood. If the first doesn't come, the men are drawn. -->
<script>
  import { onMount } from 'svelte';
  import Flame from './Flame.svelte';
  import Man from './Man.svelte';
  import { line } from './men.js';
  import { LOOK_VERSION } from './look-version.js';
  import { markReady, moving, photos } from './mode.svelte.js';
  /** @type {{ others: string[], stood: boolean }} */
  let { others, stood } = $props();
  const men = $derived(line(others));
  let lost = $state(false), asked = $state(false), here = $state(false);
  $effect(() => { if (stood) asked = true; });
  // only ever made in the browser (photos() is false on the server), so no event can be missed
  const watch = (/** @type {() => void} */ came, /** @type {() => void} */ failed) => (/** @type {HTMLImageElement} */ img) => {
    img.addEventListener('load', came); img.addEventListener('error', failed);
    return () => { img.removeEventListener('load', came); img.removeEventListener('error', failed); };
  };
  const first = watch(() => {}, () => { lost = true; }), second = watch(() => { here = true; }, () => { here = false; });
  /** @type {Flame | undefined} */ let flame = $state();
  onMount(markReady); // his phone mode is known now: photographs may show
  onMount(() => { const lift = () => flame?.spark(); addEventListener('mcsa:reacted', lift); return () => removeEventListener('mcsa:reacted', lift); });
</script>

{#snippet photo(/** @type {string} */ slot, /** @type {any} */ seen)}
  <picture><source srcset={`/look/${slot}.avif?v=${LOOK_VERSION}`} type="image/avif" /><img src={`/look/${slot}.webp?v=${LOOK_VERSION}`} alt="" width="720" height="680" decoding="async" draggable="false" {@attach seen} /></picture>
{/snippet}

{#if photos() && !lost}
  <div class="shot" class:slow={moving()} aria-hidden="true" data-photo={stood && here ? 'together' : 'before'}>
    {@render photo('rally-hard', first)}
    {#if asked}<div class="after" class:on={stood && here}>{@render photo('rally-together', second)}</div>{/if}
  </div>
  <div class="room" aria-hidden="true"></div>
{:else}
<div class="line" class:walk={moving()} aria-hidden="true" data-men={men.length + 1 + (stood ? 1 : 0)}>
  <span class="glow"></span>
  {#each men as m, i (i)}<span class="m" class:back={m.row === 1} style:--x={m.x} style:--d={`${250 + i * 130}ms`}><Man who={m.who} side={m.x < 0 ? 'right' : 'left'} /></span>{/each}
  <span class="m him"><Man who={men.length || stood ? 'stand-1' : 'today-okay'} /></span>
  {#if stood}<span class="m you" style:--x={1} style:--d="0ms"><Man who="stand-7" side="left" /></span>{/if}
  <Flame bind:this={flame} />
</div>
{/if}

<style>
  /* the caller's box: the photograph lies behind the title too, dark at the top for it and gone into the night below */
  .shot { position: absolute; inset: 0; z-index: -1; overflow: hidden; -webkit-mask: linear-gradient(black 68%, transparent); mask: linear-gradient(black 68%, transparent); }
  .shot :is(picture, .after, img) { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .shot img { object-fit: cover; object-position: 60% 40%; }
  .shot::after { content: ''; position: absolute; inset: 0; background: linear-gradient(color-mix(in srgb, var(--z-ink) 82%, transparent), color-mix(in srgb, var(--z-ink) 55%, transparent) 34%, transparent 60%); }
  .after { opacity: 0; } .after.on { opacity: 1; }
  .slow .after { transition: opacity 1.4s ease; }
  .room { height: min(270px, 68vw); }
  .line { --h: min(190px, 48vw); --fire-h: calc(var(--h) * 0.52); --fire-y: 12px; --fire-sit: 0; position: relative; height: calc(var(--h) * 1.2 + 76px); /* the fire burns in front of them, clear of their feet */ overflow: hidden; }
  .glow { position: absolute; inset: 0; background: radial-gradient(60% 48% at 50% 52%, color-mix(in srgb, var(--z-glow) 74%, transparent), transparent); }
  .m { --man-h: var(--h); position: absolute; left: 50%; bottom: 76px; width: 0; display: flex; justify-content: center; translate: calc(var(--x, 0) * var(--h) * 0.31) 0; }
  .m > :global(.slot) { flex: none; }
  .him { z-index: 1; }
  .back { --man-h: calc(var(--h) * 0.92); bottom: 102px; z-index: -1; filter: brightness(0.55); }
  .line { isolation: isolate; } .glow { z-index: -2; }
  .walk .m:not(.him) { animation: walk 0.95s cubic-bezier(0.3, 0.7, 0.3, 1) var(--d) backwards; }
  @keyframes walk { from { translate: calc(var(--from, 1) * 70vw) 0; } 25%, 75% { margin-bottom: 5px; } 50% { margin-bottom: 0; } }
  .walk .m:nth-child(even) { --from: -1; }
  .walk .you { --from: 1; }
</style>
