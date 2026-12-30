<!-- F245: a lesson as staff read it before men do. Plain words only: a source is never a link. -->
<script lang="ts">
  import { goalSays } from '$lib/goal-blanks';
  import { SAID } from '$lib/lesson-says';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import type { Lesson } from '$lib/server/pro-lessons';
  let { l, words = true }: { l: Lesson; words?: boolean } = $props();
</script>

{#if words}
  <h2>The lesson</h2>
  <p class="say">{l.body || 'Nothing written yet.'}</p>
  <h2>Sources</h2>
  <p class="say">{l.sources || 'None yet.'}</p>
  <h2>Goals he can start a Plan from</h2>
  {#if l.goals.length}<ul>{#each l.goals as g (g)}<li>{goalSays(g)}</li>{/each}</ul>{:else}<p>None. He can still start a Plan in his own words.</p>{/if}
  {#if l.sensitive}<p class="box"><b>Sensitive.</b> A clinician must look at it before men can read it.</p>{/if}
{/if}
{#if l.looks.length}
  <h2>What was said about it</h2>
  <ul class="looks">{#each l.looks as k (k.at + k.said)}<li><b>{SAID[k.said]}</b> by {k.who ?? 'somebody who has left'}, {FMT_DATE_TIME.format(new Date(k.at))}{k.version === l.version ? '' : ', about earlier words'}.{#if k.note}<span class="say">{k.note}</span>{/if}</li>{/each}</ul>
{/if}

<style>
  .say { white-space: pre-line; overflow-wrap: anywhere; }
  .looks { list-style: none; padding: 0; margin: 0; }
  .looks li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 10px 0; }
  .looks .say { display: block; margin-top: 4px; }
</style>
