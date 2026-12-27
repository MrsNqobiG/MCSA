<!-- L1105 (ON-06, ON-32): how to notice and how to talk, for somebody who is worried about a man. Always called a draft until a
     clinician signs it (docs/quality/signoff/items/clinician). Words only: the numbers are on /help, one tap away. -->
<script lang="ts">
  import ReadAloud from '$lib/ReadAloud.svelte';
  import words from '../../../config/family-guidance.v0.json';
  let { parts }: { parts: ('notice' | 'talk' | 'urgent' | 'you')[] } = $props();
  const show = $derived(parts.map((k) => ({ k, ...words[k] })));
</script>

<p class="draft" role="note">{words.draft}</p>
{#each show as p (p.k)}
  <section aria-labelledby="fg-{p.k}" data-guidance={p.k}>
    <h2 id="fg-{p.k}">{p.heading}</h2>
    <ul>{#each p.lines as l (l)}<li>{l}</li>{/each}</ul>
    {#if p.k === 'urgent'}<p class="to-help"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>{/if}
  </section>
{/each}
<ReadAloud lines={[words.draft, ...show.flatMap((p) => [p.heading, ...p.lines])]} label={words.readLabel} action="family.readAloud" />

<style>
  .draft { margin: 0; font-weight: 700; }
  section { display: flex; flex-direction: column; gap: 4px; margin-top: 8px; }
  section[data-guidance][data-guidance] h2 { margin: 0; font: 500 calc(27px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  ul { list-style: none; margin: 0; padding: 0; line-height: 1.5; }
  li { padding: 12px 0; border-top: 1px solid var(--lk-hair); }
  li:first-child { border-top: 0; }
  .to-help a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
