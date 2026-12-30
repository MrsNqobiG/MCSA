<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import NoteView from '$lib/NoteView.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const draft = $derived(form && 'draft' in form ? form.draft : undefined), note = $derived(form && 'note' in form ? form.note : undefined), words = $derived(form && 'words' in form ? String(form.words ?? '') : ''), ok = $derived(Boolean(form && 'ok' in form && form.ok));
  const box = $derived(draft ?? (data.state === 'none' ? { labels: data.labels, texts: data.labels.map(() => ''), seen: '', form: data.form } : undefined));
</script>

<!-- PR-26 One session's note (F352). The headings are ⟦CLINICIAN-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧. Server-only (csr = false). -->
<svelte:head><title>Session note</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-26" data-state={data.state}>
  <h1>Session note</h1>
  {#if form && 'message' in form && form.message}<p class="box" role={ok ? 'status' : 'alert'}>{form.message}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    <p>{data.handle}, {WHEN.format(data.at)}</p>
    {#if data.state === 'no_yes'}
      <p class="box">He hasn't said yes to notes being kept here, so there is nothing to write in. He can say yes under My bookings, then Notes about my sessions. Until then, keep your notes in your own practice records.</p>
    {:else if data.state === 'closed'}
      <p class="box">He took his yes back, so this note is closed to you here. If he asks for his notes, you can still give them to him.</p>
    {/if}
    {#if box && (data.state !== 'signed' || !ok)}
      {#if data.state === 'none' && !draft}<nav class="row" aria-label="Kind of session">{#each data.forms as f (f.id)}<a class="back" href="?form={f.id}" aria-current={f.id === data.form ? 'page' : undefined}>{f.name}</a>{/each}</nav>{/if}
      <p class="box"><b>Nobody watches these notes.</b> If he is in danger, don't only write it down: use the help numbers with him now.</p>
      <form method="POST" action="?/save" class="fields">
        <input type="hidden" name="form" value={box.form} /><input type="hidden" name="seen" value={box.seen} />
        <p>Leave out what isn't needed. He may read this one day.</p>
        {#each box.labels as l, i (l)}<label for="t{i}">{l}</label><textarea id="t{i}" name="t{i}" rows="4" maxlength={data.most}>{box.texts[i]}</textarea>{/each}
        <button name="do" value="draft" class="ghost">Save as a draft</button>
        <p>Once it is signed it can't be changed. You can only add to it.</p>
        <button name="do" value="sign">Sign and lock</button>
      </form>
    {:else if note}
      <article><h2>The note</h2><NoteView {note} /></article>
      {#if note.given}<p>He has this note.</p>{/if}
    {:else if data.state === 'draft' || data.state === 'signed'}
      <form method="POST" action="?/open"><p>{data.state === 'draft' ? 'There is a draft. It is not signed.' : 'The note is signed and locked.'} Opening it is written down, and he can see that you did.</p><button>Open the note</button></form>
    {/if}
    {#if data.state === 'signed'}
      <form method="POST" action="?/add" class="fields"><h2>Correct or add</h2><label for="words">What is corrected or added, and why</label><textarea id="words" name="words" rows="4" maxlength={data.most} required>{words}</textarea><button class="ghost">Add and sign</button></form>
    {/if}
  {/if}
  <a class="back" href="/expert/notes">All session notes</a>
</main>

<style>
  nav a:not([aria-current]) { text-decoration: none; }
  nav a[aria-current] { text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 3px; }
</style>
