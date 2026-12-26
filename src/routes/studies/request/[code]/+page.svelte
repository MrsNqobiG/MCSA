<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { count, groups, STATE } from '$lib/request-says';
  let { data, form } = $props();
  const r = $derived(data.r), STEPS = ['submitted', 'running', 'released'] as const, at = $derived(r ? { waiting: -1, over: -1, refused: -1, submitted: 0, running: 1, checking: 1, released: 2 }[r.state] : -1);
</script>

<!-- N76 Research request (F271): a researcher's own link. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Server-only (csr = false). -->
<svelte:head><title>Research request</title><meta name="robots" content="noindex" /></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N76" data-state={r?.state ?? (data.down ? 'down' : 'unknown')}>
  <h1>Research request</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.sent && r?.state === 'submitted'}<p class="box" role="status">Your code is in. Keep this link: the answer comes here.</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open the link again in a moment.</p>
  {:else if !r}<p>We do not know this link. Copy the whole link and open it again.</p>
  {:else}
    <p>For <b>{r.team}</b>. Study: {r.study}. Ethics reference: {r.ethicsRef}.</p>
    <p class="box"><b>Made-up data only.</b> Nothing here comes from real men.</p>
    {#if at >= 0}<ol class="steps">{#each STEPS as s, i (s)}<li aria-current={i === at ? 'step' : undefined}>{STATE[s]}{i === at ? ': now' : i < at ? ': done' : ''}</li>{/each}</ol>{/if}
    {#if r.state === 'over'}<p>This link does not take code any more. Ask the admin who sent it for a new one.</p>
    {:else if r.state === 'waiting'}
      <h2>How it works</h2>
      <ul class="how"><li>You send your code. A person runs it for you. You never get rows about men.</li><li>You get back counts for groups. Under 10 is hidden, and the rest is rounded to 5.</li><li>Two admins agree before you see anything.</li></ul>
      <form method="POST" class="fields"><label>What do you want to find out?<textarea name="question" rows="3" required maxlength={data.most.question}>{form?.kept?.question ?? ''}</textarea></label>
        <label>Your code<textarea name="code" class="code" rows="10" required maxlength={data.most.code} spellcheck="false" autocapitalize="off">{form?.kept?.code ?? ''}</textarea></label><p>You can send once. Check it first.</p><button>Send the code</button></form>
    {:else}
      <h2>Your question</h2><p class="msg">{r.question}</p>
      {#if r.state === 'refused'}<h2>Not released</h2><p class="msg">{r.note}</p>
      {:else if r.rows}<h2>Result</h2><p class="msg">{r.method}</p>
        <table><thead><tr><th scope="col">Group</th><th scope="col">Men (made-up)</th></tr></thead><tbody>{#each r.rows as x (x.label)}<tr><th scope="row">{x.label}</th><td>{count(x.n)}</td></tr>{/each}</tbody></table>
        <p>{groups(r.rows)} Under 10 is hidden, and the rest is rounded to 5. There is no total, because it could give a hidden group away.</p>
      {:else if r.state === 'checking'}<p>It has run. Two admins must agree before you see the result.</p>
      {:else}<p>Nothing to do now. Open this link again later.</p>{/if}
    {/if}
  {/if}
</main>

<style>
  textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; } .code { font-family: ui-monospace, monospace; }
  .steps, .how { padding-left: 22px; margin: 0; } .steps li, .how li { margin: 4px 0; } [aria-current] { font-weight: 700; }
  table { width: 100%; border-collapse: collapse; } th, td { text-align: left; padding: 10px 8px 10px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; } tbody th { font-weight: 400; }
</style>
