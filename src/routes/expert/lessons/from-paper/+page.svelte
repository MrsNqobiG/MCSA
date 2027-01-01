<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { SENSITIVE } from '$lib/lesson-says';
  let { data, form } = $props();
  const r = $derived(form && 'read' in form ? form.read : null);
</script>

<!-- PR-38 A lesson from a paper (F249). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>A lesson from your paper</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-38">
  <h1>A lesson from your paper</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !r}
    <p>Paste the words of your paper. The app finds its headings by fixed rules, and you make them into a lesson in your own words. No AI reads it, and the paper itself is not kept.</p>
    <form method="POST" action="?/read" enctype="multipart/form-data" class="fields"><label>The words of the paper<textarea name="paper" rows="12" required>{form && 'paper' in form ? form.paper : ''}</textarea></label><p>At most {data.paper.toLocaleString('en-ZA')} letters.</p><p>Leave out anything about a real person.</p><button>Find the headings</button></form>
  {:else}
    {#if r.headings.length}<p role="status">Found {r.headings.length === 1 ? '1 heading' : `${r.headings.length} headings`}. Keep what a man can use and write under each one.</p>
    {:else if !form || !('message' in form)}<p class="box" role="status">No headings found. You can still write your outline below.</p>{/if}
    {#if r.words.length}<p><b>Words it uses most:</b> {r.words.join(', ')}.</p>{/if}
    {#if r.topics.length}<p><b>It may fit:</b> {r.topics.join('; ')}.</p>{/if}
    <form method="POST" action="?/keep" class="fields">
      <label>Name of the lesson<input name="title" required maxlength={data.most.title} value={r.title} /></label>
      <label>Your outline<textarea name="body" rows="14" maxlength={data.most.body}>{r.body}</textarea></label>
      <label>Sources: name the paper, who wrote it and when<textarea name="sources" rows="3" required maxlength={data.most.sources}>{r.sources}</textarea></label>
      <label class="tick"><input type="checkbox" name="sensitive" value="yes" checked={r.sensitive} /> Sensitive: it is about {SENSITIVE}. A clinician must look at it too.</label>
      <label class="tick"><input type="checkbox" name="rights" value="yes" /> I hold the rights to use this paper here.</label>
      <button>Save as a draft</button>
    </form>
    <a class="back" href="/expert/lessons/from-paper">Start again with another paper</a>
  {/if}
  <a class="back" href="/expert/lessons">My lessons</a>
</main>

<style>
  input:not([type='checkbox']), textarea { width: 100%; box-sizing: border-box; }
  textarea { padding: 10px 12px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
