<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { count, groups, stateOf } from '$lib/request-says';
  let { data, form } = $props();
  const r = $derived(data.r), kept = $derived((form && 'kept' in form ? form.kept : undefined) as { method: string; table: string } | undefined), note = $derived(form && 'note' in form ? String(form.note) : '');
  const DID: Record<string, string> = { run: 'It is marked as running. The researcher sees that.', checked: 'The table is checked. A different admin must release it.', released: 'It is released. The researcher sees it on the link.', refused: 'It is not released. The researcher sees your reason.' };
</script>

<!-- N76 One research request, for the admins (F271). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Research request</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N76">
  <h1>Research request</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !r}<p class="box" role="alert">This request could not be loaded. Open it again in a moment.</p>
  {:else}
    <p data-state={r.state}><b>{stateOf(r)}.</b> For {r.team}. Study: {r.study}.</p>
    {#if r.state === 'waiting'}<p>{r.late ? 'Make a new link on the page of the study.' : 'The researcher has not sent anything yet.'}</p>
    {:else}
      <h2>The question</h2><p class="msg">{r.question}</p>
      <details><summary>The code. The app never runs it</summary><!-- svelte-ignore a11y_no_noninteractive_tabindex --><pre tabindex="0" role="region" aria-label="The code">{r.code}</pre></details>
    {/if}
    {#if r.state === 'submitted'}<form method="POST" action="?/run" class="fields"><p>Read the code first. Then a person runs it, outside the app, on made-up data only.</p><button>Mark it as running</button></form>
    {:else if r.state === 'running'}<h2>Check the result</h2>
      <form method="POST" action="?/result" class="fields"><label>How the numbers were made<textarea name="method" rows="2" required maxlength={data.most.method}>{kept?.method ?? ''}</textarea></label>
        <label>The table: one group on each line, a comma, then the number<textarea name="table" rows="6" required maxlength={data.most.table}>{kept?.table ?? ''}</textarea></label><p>Under 10 is hidden and the rest is rounded to 5. If only one group is hidden, the next smallest is hidden too. A table with more than {data.share}% of the men in one group is refused. The numbers you type here are not kept.</p><button>Check the table</button></form>
    {:else if r.rows}<h2>The checked table</h2><p class="msg">{r.method}</p>
      <table><thead><tr><th scope="col">Group</th><th scope="col">Men (made-up)</th></tr></thead><tbody>{#each r.rows as x (x.label)}<tr><th scope="row">{x.label}</th><td>{count(x.n)}</td></tr>{/each}</tbody></table><p>{groups(r.rows)}</p>
      {#if r.state === 'checking'}{#if r.mine}<p>You did the check, so a different admin must release it.</p>{:else}<form method="POST" action="?/release" class="fields"><p>Look for a group so narrow that one man could be known by it. After this the researcher sees the table.</p><button>Release it</button></form>{/if}{/if}
    {:else if r.state === 'refused'}<h2>Why it is not released</h2><p class="msg">{r.note}</p>{/if}
    {#if r.state === 'submitted' || r.state === 'running' || r.state === 'checking'}<h2>Say no</h2><form method="POST" action="?/refuse" class="fields"><label>Why? The researcher reads this<textarea name="note" rows="2" required maxlength={data.most.note}>{note}</textarea></label><button class="ghost">Do not release it</button></form>{/if}
    <a class="back" href="/admin/studies/{r.studyId}">{r.study}</a>
  {/if}
</main>

<style>
  textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; } summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; } pre { white-space: pre-wrap; overflow-wrap: anywhere; border: 1px solid var(--line); padding: 10px; margin: 0; max-height: 60vh; overflow: auto; }
  table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 10px 8px 10px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; } tbody th { font-weight: 400; }
</style>
