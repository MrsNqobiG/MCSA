<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const kept = $derived((form && 'kept' in form ? form.kept : {}) as Record<string, string>);
  const DID: Record<string, string> = { asked: 'Asked. A different admin must say yes.', taken: 'The job is taken away. Nobody can open a flagged conversation now.' };
</script>

<!-- N48, the admins' side (F267). ⟦COPY-UNREVIEWED⟧ ⟦LEGAL-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Who supervises the professionals</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N48-admin">
  <h1>Who supervises the professionals</h1>
  <p>One person: the clinical lead. That person can open a conversation a professional flagged, after writing why. Nobody else can, and no admin can.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.lead}
    <p data-lead><b>{data.lead.handle}</b>, since {WHEN.format(new Date(data.lead.since))}.</p>
    <h2>Take the job away</h2>
    <p>One admin is enough. The person is signed out, and the times that were offered are gone.</p>
    <form method="POST" action="?/take" class="fields"><label>Why (logged)<input name="reason" required maxlength={data.most} value={form && 'take' in form ? form.take : ''} /></label><button>Take the job away from {data.lead.handle}</button></form>
  {:else}
    <p class="box" data-nobody>Nobody has this job. No flagged conversation can be opened.</p>
    {#each data.waits as w (w)}<p>{w} was asked for. <a href="/admin/approvals">A different admin must decide</a></p>{/each}
    <h2>Give somebody the job</h2>
    <p>Only a professional who was checked. A different admin must say yes within {data.days} days.</p>
    <form method="POST" action="?/ask" class="fields">
      <label>Name in the app<input name="handle" required maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" value={kept.handle ?? ''} /></label>
      <label>Why this person (the person and the other admins can read this)<input name="reason" required maxlength={data.most} value={kept.reason ?? ''} /></label>
      <label class="tick"><input type="checkbox" name="agreed" required /> This person said yes</label>
      <button>Ask for a second admin</button></form>
  {/if}
  <a class="back" href="/admin/access">Who has access</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .tick { flex-direction: row; align-items: center; gap: 10px; min-height: 48px; }
  .tick input { width: 24px; min-height: 24px; flex: none; }
  p a { display: inline-block; padding: 12px 0; color: var(--ink); }
</style>
