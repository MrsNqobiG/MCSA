<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { STATE } from '$lib/study-says';
  let { data, form } = $props();
</script>

<!-- RS-02 Study register and ethics gate (F270). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Studies</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="RS-02">
  <h1>Studies</h1>
  <p>An ethics committee approves every study first. One admin writes it down, and a different one opens it. The app collects nothing for a study yet.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.gone}<p class="box" role="status">The draft is deleted.</p>{/if}
  {#if !data.list}<p class="box" role="alert">The studies could not be loaded. Open this page again in a moment.</p>
  {:else if data.list.length}<ul class="rows">{#each data.list as s (s.id)}<li id="s-{s.id}" data-study={s.status}><a class="back" href="/admin/studies/{s.id}">{s.title}</a><span>{STATE[s.status]}.</span></li>{/each}</ul>
    {#if data.next}<a class="back" href="/admin/studies?pages={data.next}#s-{data.list.at(-1)?.id}">Show older ones</a>{/if}
  {:else}<p>No study yet.</p>{/if}
  <h2>Write one down</h2>
  <form method="POST" class="fields"><label>Name men will see<input name="title" required maxlength={data.most.title} value={form?.title ?? ''} /></label>
    <fieldset><legend>What kind</legend><label class="tick"><input type="radio" name="tier" value="B" required /> Questions over some time</label><label class="tick"><input type="radio" name="tier" value="C" required /> Interviews or group talks</label></fieldset><button>Start the draft</button></form>
  <a class="back" href="/admin/research">Every question researchers asked</a>
  <a class="back" href="/admin/studies/consent">Who said yes to research</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 8px 0; gap: 0; }
  input:not([type='radio']) { width: 100%; box-sizing: border-box; } fieldset { border: 0; padding: 0; margin: 0; } legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; } .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
