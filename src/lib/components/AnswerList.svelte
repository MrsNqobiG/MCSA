<!-- G44: one searchable list for the common questions and the glossary (layout first drafted by Gemini, batch 21). Works
     without JavaScript as a plain list; the search and the topic buttons only hide what does not match. -->
<script lang="ts" module>
  export type Answer = { topic: string; title: string; text: string; href?: string; link?: string };
</script>
<script lang="ts">
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { Field } from '$lib/look/kit/index.js';

  let { items, search, hint, none }: { items: Answer[]; search: string; hint: string; none: string } = $props();
  let topic = $state('All');
  let query = $state('');
  const topics = $derived(['All', ...new Set(items.map((i) => i.topic))]);
  const words = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));
  const shown = $derived(items.filter((i) => (topic === 'All' || i.topic === topic) && words.every((w) => `${i.title} ${i.text}`.toLowerCase().includes(w))));
  const clear = () => { topic = 'All'; query = ''; };
</script>

<Field bind:value={query} label={search} {hint} name="q" maxlength={64} />
<div class="topics" role="group" aria-label="Topic">
  {#each topics as t (t)}<button type="button" class="lk-btn sm ghost" aria-pressed={topic === t} onclick={() => (topic = t)}>{t}</button>{/each}
</div>
{#if topic !== 'All' || words.length}<button type="button" class="lk-btn ghost" data-clear onclick={clear}>Clear filters</button>{/if}
<p class="lk-meta" role="status">{shown.length} of {items.length} shown</p>
{#if shown.length}
  <ul>
    {#each shown as i (i.title)}
      <li data-answer>
        <h2>{i.title}</h2>
        <p>{i.text}</p>
        {#if i.href}<a href={i.href} data-sveltekit-reload>{i.link}</a>{/if}
      </li>
    {/each}
  </ul>
{:else}<EmptyState icon="info" text={none} />{/if}

<style>
  .topics { display: flex; flex-wrap: wrap; gap: 8px; }
  .topics .lk-btn.sm { width: auto; flex: none; }
  .topics [aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); overflow-wrap: anywhere; }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  li p { margin: 6px 0 0; }
  li a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
