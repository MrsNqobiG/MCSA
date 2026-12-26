<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHAT } from '$lib/directory-problem-says';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const when = (s: string) => FMT_DATE_TIME.format(new Date(s));
</script>

<!-- HP-32, AD-08 in part (L838). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Problems in the directory</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page">
  <h1>Problems in the directory</h1>
  <p>What people say is wrong with an entry. We don’t know who reported it. Check it yourself, by phone if it is about a number. Closing a report does not change the entry: the correction goes in with the directory’s own check.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.closed}<p class="box" role="status">Saved. The report is closed.</p>{:else if data.corrected}<p class="box" role="status">Saved. It is off the list.</p>{/if}
  {#if !data.all}<p class="box" role="alert">The reports could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.all.open.length}<ul>{#each data.all.open as p (p.id)}{@const was = form?.id === p.id ? form : null}<li data-problem={p.id}>
      <h2>{p.entryName}</h2>
      <p><b>{WHAT[p.what]}.</b> {p.times === 1 ? `Reported once, ${when(p.first)}.` : `Reported ${p.times} times, first ${when(p.first)}, last ${when(p.last)}.`}</p>
      <a class="back" href="/directory/{encodeURIComponent(p.entryId)}">Open the entry</a>
      <form method="POST" class="fields">
        <input type="hidden" name="id" value={p.id} /><input type="hidden" name="times" value={p.times} />
        <label>What you found<select name="outcome" required><option value="">Pick one</option><option value="right" selected={was?.outcome === 'right'}>The entry is right</option><option value="fix" selected={was?.outcome === 'fix'}>The entry must be corrected</option></select></label>
        <label>How you checked it<input name="how" required maxlength={data.most} value={was?.how ?? ''} /></label>
        <button aria-label="Close this report: {p.entryName}, {WHAT[p.what]}">Close this report</button>
      </form></li>{/each}</ul>
    {:else}<p>No report is open.</p>{/if}
    {#if data.all.toFix.length}<h2>To be corrected</h2>
      <p>Men still see these as they are. Put the correction in with the directory’s own check first, then mark it here.</p>
      <ul>{#each data.all.toFix as p (p.id)}<li data-to-fix={p.id}><b>{p.entryName}</b><span>{WHAT[p.what]}</span><span>{p.how}</span><a class="back" href="/directory/{encodeURIComponent(p.entryId)}">Open the entry</a>
        <form method="POST"><input type="hidden" name="corrected" value={p.id} /><button class="ghost" aria-label="The correction is in: {p.entryName}, {WHAT[p.what]}">The correction is in</button></form></li>{/each}</ul>{/if}
    {#if data.all.done.length}<h2>Closed lately</h2><ul>{#each data.all.done as p (p.id)}<li><b>{p.entryName}</b><span>{WHAT[p.what]}. {p.outcome === 'fix' ? 'The entry was corrected.' : 'The entry is right.'}</span><span>{p.how}</span></li>{/each}</ul>{/if}
  {/if}
  <a class="back" href="/admin">Back to the admin page</a>
</main>
