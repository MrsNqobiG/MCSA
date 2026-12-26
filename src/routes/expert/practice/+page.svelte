<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const n = $derived(data.a.length);
</script>

{#snippet verdict(x: NonNullable<typeof data.last>)}
  <p>You: {x.picked}.</p>
  <p>{x.same ? 'The draft guidance says the same.' : `The draft guidance says: ${x.best.join('. Or: ')}.`} {x.why}</p>
{/snippet}

<!-- PR-19 Practice shift (F250). ⟦COPY-UNREVIEWED⟧ Made-up tickets; nothing is stored. Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{data.step ? `Practice, step ${n + 1} of ${data.of}` : 'Practice, done'}</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-19">
  <h1>Practice shift</h1>
  <p class="box"><b>PRACTICE. Not a real person.</b> Every ticket here is made up. Nothing you pick is saved, and nobody sees it. The answers are a draft.</p>
  {#if data.step}
    {#if data.last}<section aria-label="The last step" data-last><h2>The last step</h2>{@render verdict(data.last)}</section>{/if}
    <h2>Step {n + 1} of {data.of}: {data.step.title}</h2>
    {#each data.step.scene as line (line)}<p>{line}</p>{/each}
    {#if data.step.queue.length}<ul class="rows">{#each data.step.queue as t (t)}<li>{t}</li>{/each}</ul>{/if}
    <p id="ask"><b>{data.step.ask}</b></p>
    <div class="picks" role="group" aria-labelledby="ask">{#each data.step.picks as p, i (p)}<form method="GET"><button name="a" value="{data.a}{i}">{p}</button></form>{/each}</div>
  {:else}
    <h2>Done. All {data.of} steps</h2>
    {#each data.end as line (line)}<p>{line}</p>{/each}
    {#each data.all as x, i (i)}<div class="line"><h3>{i + 1}. {x.title}</h3>{@render verdict(x)}</div>{/each}
    <a class="back" href="/expert/practice">Start again</a>
  {/if}
  <a class="back" href="/expert">The real queue</a>
</main>

<style>
  .picks { display: flex; flex-direction: column; gap: 10px; }
  .picks button { width: 100%; }
  .line { border-bottom: 1px solid var(--line); padding-bottom: 10px; }
</style>
