<!-- The rally's picture (operator, 25 Dec 2026: docs/design/fire-2026-12-25, "Check-in and rally"): one man, and beside him only men
     who really stood with him, up to what fits. The viewer's own man walks in when `stood` turns true, and the caller turns it
     true only after the server has said yes. Decoration: the words beside it say the same. -->
<script>
  import { onMount } from 'svelte';
  import Flame from './Flame.svelte';
  import Man from './Man.svelte';
  import { line } from './men.js';
  import { moving } from './mode.svelte.js';
  /** @type {{ others: string[], stood: boolean }} */
  let { others, stood } = $props();
  const men = $derived(line(others));
  /** @type {Flame} */ let flame;
  onMount(() => { const lift = () => flame?.spark(); addEventListener('mcsa:reacted', lift); return () => removeEventListener('mcsa:reacted', lift); });
</script>

<div class="line" class:walk={moving()} aria-hidden="true" data-men={men.length + 1 + (stood ? 1 : 0)}>
  <span class="glow"></span>
  {#each men as m, i (i)}<span class="m" class:back={m.row === 1} style:--x={m.x} style:--d={`${250 + i * 130}ms`}><Man who={m.who} side={m.x < 0 ? 'right' : 'left'} /></span>{/each}
  <span class="m him"><Man who={men.length || stood ? 'stand-1' : 'today-okay'} /></span>
  {#if stood}<span class="m you" style:--x={1} style:--d="0ms"><Man who="stand-7" side="left" /></span>{/if}
  <Flame bind:this={flame} />
</div>

<style>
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
