<!-- F7: one crew, said the same way everywhere. Never how many men are in it. -->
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
  .crew-card { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .crew-card h2 { margin: 0; font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); overflow-wrap: anywhere; }
  .crew-card p { margin: 0; font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
</style>
