<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const SAY = { keep: 'Keep it', remove: 'Remove it', leave: 'Leave it open and tell the operator' } as Record<string, string>;
  const n = $derived(data.a.length);
</script>

{#snippet verdict(x: NonNullable<typeof data.last>)}
  <p>You: {SAY[x.picked]}. {x.picked === x.best ? 'The guidance says the same.' : `The guidance says: ${SAY[x.best]}.`}{x.rule ? ` The rule: ${x.rule}.` : ''}</p>
  <p>{x.why}</p>
{/snippet}

<!-- MD-20 Practice shift (F170, L971). ⟦COPY-UNREVIEWED⟧ Made-up reports; a run is kept only when he presses. Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Practice</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-20">
  <h1>Practice</h1>
  <p class="box"><b>PRACTICE. Not a real person.</b> Every report here is made up. Nothing you pick is saved unless you save the run at the end, and nobody else sees how you did. The answers are a draft.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.kept}<p class="box" role="status">Saved. Only you can see it.</p>{/if}
  {#if data.item}
    {#if data.last}<section aria-label="The last one" data-last><h2>The last one</h2>{@render verdict(data.last)}</section>{/if}
    <h2>Report {n + 1} of {data.of}</h2>
    {#if !data.taken}
      <p>{data.item.kind} was reported. Take it first: in the real queue, the others then see that somebody has it.</p>
      <form method="GET"><input type="hidden" name="a" value={data.a} /><button name="t" value="1">Take it</button></form>
    {:else}
    <p>{data.item.kind}:</p>
    <p class="words">{data.item.text}</p>
    <p>The reporter wrote: {data.item.reason}</p>
    <div class="picks">{#each [['k', 'keep'], ['r', 'remove'], ['l', 'leave']] as [c, w] (c)}<form method="GET"><button name="a" value={data.a + c}>{SAY[w]}</button></form>{/each}</div>
    {/if}
  {:else}
    <h2>Done. All {data.of} of them</h2>
    {#each data.all as x, i (i)}<div class="line"><h3>{i + 1}. {x.kind}</h3><p class="words">{x.text}</p>{@render verdict(x)}</div>{/each}
    <form method="POST" action="?/keep"><input type="hidden" name="a" value={data.a} /><button>Save this run in my log</button></form>
    <a class="back" href="/staff/practice">Start again</a>
  {/if}
  {#if !data.a}
    <h2>Your practice log</h2>
    {#if !data.log}<p class="box" role="alert">Your log could not be loaded. You can still practise.</p>
    {:else if data.log.length}
      <ul class="plain">{#each data.log as r (r.at)}<li><time datetime={r.at}>{WHEN.format(new Date(r.at))}</time>: {r.same} of {r.of} the same as the guidance</li>{/each}</ul>
      <form method="POST" action="?/clear"><button class="ghost">Clear my log</button></form>
    {:else}<p>Nothing kept yet.</p>{/if}
  {/if}
  <a class="back" href="/staff/guide">Rules and guidance</a>
  <a class="back" href="/staff/shift">Your shift</a>
</main>

<style>
  .words { overflow-wrap: anywhere; border: 1px solid var(--line); padding: 10px 12px; }
  .picks { display: flex; flex-direction: column; gap: 10px; }
  .picks button { width: 100%; }
  .line { border-bottom: 1px solid var(--line); padding-bottom: 10px; }
</style>
