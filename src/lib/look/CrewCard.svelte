<!-- F7: one crew, said the same way everywhere. Never how many men are in it.
     G108 (docs/design/fire-2026-12-25): a crew is one thing he picks or belongs to, so it keeps its card on open pages
     (operator, 26 Dec: "what to keep a card on"); its name is large, the same everywhere it is used. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { CrewCard } from '$lib/crews-client';
  let { crew, children }: { crew: CrewCard; children?: Snippet } = $props();
</script>

<section class="crew-card" aria-label={crew.name} data-crew={crew.id}>
  <h2>{crew.name}</h2>
  <p>{crew.theme}{#if crew.sensitive}{' (private theme)'}{/if}</p>
  <p>{crew.language} · {crew.time}{#if crew.province}{` · ${crew.province}`}{/if}</p>
  <p>{crew.guide}</p>
  {@render children?.()}
</section>

<style>
  .crew-card { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .crew-card + :global(.panel) { border-top: 0; padding-top: 10px; } /* the card already ends it: no line under a card */
  .crew-card h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.05 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); overflow-wrap: anywhere; }
  .crew-card p { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.45; }
</style>
