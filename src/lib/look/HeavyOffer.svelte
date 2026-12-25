<!-- The quiet help offer under a box when his words sound heavy. Plain on purpose (help screens stay plain); it never stops
     him posting, and it says nothing about what the app thinks of him. Draws nothing for any other words.
     G46: once such words leave the box, sent, the offer stays. It is kept in memory only, never on the phone. -->
<script module lang="ts">
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  let carried = false;
  /** he is about to be taken to another page because his words went: the offer there takes over */
  export const carryHelp = (words: string) => { carried = hasHeavyWordsInText(words); };
</script>

<script lang="ts">
  let { text = '', verb = 'post' }: { text?: string; verb?: string | null } = $props();
  const heavy = $derived(hasHeavyWordsInText(text));
  let stays = $state(carried);
  carried = false;
  let was = false;
  $effect(() => { if (was && !text.trim()) stays = true; was = heavy; });
</script>

{#if heavy || stays}
  <aside class="heavy-offer" data-plain="" aria-label="Help is available">
    <p>Those words sound heavy. {verb && heavy ? `You can still ${verb} them, and a` : 'A'} real person is one tap away.</p>
    <a class="help-now" href="/help" data-sveltekit-reload>Open the help card</a>
  </aside>
{/if}

<style>
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .heavy-offer .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
