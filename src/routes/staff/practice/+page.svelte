<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const SAY = { keep: 'Keep it', remove: 'Remove it', leave: 'Leave it open and tell the operator' } as Record<string, string>;
  const n = $derived(data.a.length);
</script>

{#snippet verdict(x: NonNullable<typeof data.last>)}
  <p>You: {SAY[x.picked]}. {x.picked === x.best ? 'The guidance says the same.' : `The guidance says: ${SAY[x.best]}.`}{x.rule ? ` The rule: ${x.rule}.` : ''}</p>
  <p>{x.why}</p>
{/snippet}

<!-- MD-20 Practice shift (F170). ⟦COPY-UNREVIEWED⟧ Made-up reports; nothing is stored. Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Practice</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-20">
  <h1>Practice</h1>
  <p class="box"><b>PRACTICE. Not a real person.</b> Every report here is made up. Nothing you pick is saved, and nobody sees how you did. The answers are a draft.</p>
  {#if data.item}
    {#if data.last}<section aria-label="The last one" data-last><h2>The last one</h2>{@render verdict(data.last)}</section>{/if}
    <h2>Report {n + 1} of {data.of}</h2>
    <p>{data.item.kind}:</p>
    <p class="words">{data.item.text}</p>
    <p>The reporter wrote: {data.item.reason}</p>
    <div class="picks">{#each [['k', 'keep'], ['r', 'remove'], ['l', 'leave']] as [c, w] (c)}<form method="GET"><button name="a" value={data.a + c}>{SAY[w]}</button></form>{/each}</div>
  {:else}
    <h2>Done. All {data.of} of them</h2>
    {#each data.all as x, i (i)}<div class="line"><h3>{i + 1}. {x.kind}</h3><p class="words">{x.text}</p>{@render verdict(x)}</div>{/each}
    <a class="back" href="/staff/practice">Start again</a>
  {/if}
  <a class="back" href="/staff/guide">Rules and guidance</a>
  <a class="back" href="/staff/shift">Your shift</a>
</main>

<style>
  .words { overflow-wrap: anywhere; border-left: 3px solid var(--line); padding-left: 12px; }
  .picks { display: flex; flex-direction: column; gap: 10px; }
  .picks button { width: 100%; }
  .line { border-bottom: 1px solid var(--line); padding-bottom: 10px; }
</style>
