<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (s: string) => FMT_DATE_TIME.format(new Date(s));
  const kept = $derived((form?.kept ?? {}) as Record<string, string>);
  const DID: Record<string, string> = { asked: 'Asked. The other admins are told.', yes: 'You said yes. It is done.', no: 'You said no. The one who asked can read why.', back: 'Taken back. Nothing changed.' };
  const what = (r: { kind: string; about: string; role: string | null }) => r.kind === 'supervision' ? `Let ${r.about} supervise the professionals` : r.kind === 'give_role' ? `Make ${r.about} ${r.role === 'admin' ? 'an admin' : 'a moderator'}` : `Whose mark is ${r.about}?`;
  const END = { approved: 'Yes', declined: 'No', withdrawn: 'Taken back' };
</script>

<!-- AD-02 Two-person approvals (F188). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Things that need two admins</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="AD-02">
  <h1>Things that need two admins</h1>
  <p>One admin asks and a different admin decides. You can't decide your own request.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !form && data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Waiting</h2>
    {#if data.reports}<a class="back" href="/admin/transparency">A transparency report waits for a second admin</a>{/if}
    {#if data.waiting.length}<ul class="rows">{#each data.waiting as r (r.id)}<li data-request={r.about}>
      <h3>{what(r)}</h3>
      <p>Why: {r.reason}</p>
      <p>Asked by {r.mine ? 'you' : (r.by ?? 'an admin whose account is gone')}, {at(r.at)}. It runs out {at(r.until)}.</p>
      {#if r.mine}
        <p>A different admin must decide this.</p>
        <form method="POST" action="?/back"><input type="hidden" name="id" value={r.id} /><button class="ghost" aria-label="Take it back: {what(r)}">Take it back</button></form>
      {:else}
        {#if r.kind === 'give_role'}<p>If you say yes, he is signed out and has the role when he signs in again.</p>{:else if r.kind === 'supervision'}<p>If you say yes, this person can open a conversation a professional flagged, after writing why. Nobody else can.</p>{:else}<p>If you say yes, only the admin who asked sees the name, for {data.hours} hours.</p>{/if}
        <form method="POST" action="?/yes"><input type="hidden" name="id" value={r.id} /><button aria-label="Say yes: {what(r)}">Say yes</button></form>
        <form method="POST" action="?/no" class="fields"><input type="hidden" name="id" value={r.id} /><label>Why not (the one who asked can read this)<input name="note" required maxlength={data.most} /></label><button class="ghost" aria-label="Say no: {what(r)}">Say no</button></form>
      {/if}
    </li>{/each}</ul>{:else if !data.reports}<p>Nothing is waiting.</p>{/if}

    <h2>Ask for something</h2>
    <details open={'handle' in kept}><summary>Give somebody a staff role</summary>
      <form method="POST" action="?/role" class="fields">
        <p>Only after he was screened and said yes. For a professional, use <a href="/verify">Experts waiting for a check</a>.</p>
        <label>His name in the app<input name="handle" required maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" value={kept.handle ?? ''} /></label>
        <label>Role<select name="role" required><option value="moderator" selected={kept.role !== 'admin'}>Moderator</option><option value="admin" selected={kept.role === 'admin'}>Admin</option></select></label>
        <label>Why he should have it (he and the other admins can read this)<input name="reason" required maxlength={data.most} value={'handle' in kept ? kept.reason : ''} /></label>
        <label class="tick"><input type="checkbox" name="agreed" required /> He said yes to this role</label>
        <button>Ask for this role</button></form></details>
    <details open={'mark' in kept}><summary>Find out whose mark is in the log</summary>
      <form method="POST" action="?/name" class="fields">
        <label>The mark (six letters and numbers)<input name="mark" required maxlength="6" autocomplete="off" autocapitalize="off" spellcheck="false" value={kept.mark ?? ''} /></label>
        <label>Why you need the name (the other admins can read this)<input name="reason" required maxlength={data.most} value={'mark' in kept ? kept.reason : ''} /></label>
        <button>Ask for the name</button></form></details>
    <p>A request runs out after {data.days} days.</p>

    <h2>Decided</h2>
    {#if data.decided.length}<ul class="rows">{#each data.decided as r (r.id)}<li data-decided={r.about}>
      <h3>{what(r)}</h3>
      <p><b>{END[r.outcome]}.</b> {at(r.at)}{r.outcome === 'withdrawn' ? '' : `, by ${r.by ?? 'an admin whose account is gone'}`}. Asked by {r.asker ?? 'an admin whose account is gone'}.</p>
      <p>Why it was asked: {r.reason}</p>
      {#if r.note}<p>Why not: {r.note}</p>{/if}
      {#if r.name}<p class="box">It is <b>{r.name}</b>. Only you see this, for {data.hours} hours after the yes.</p>{/if}
    </li>{/each}</ul>{:else}<p>Nothing yet.</p>{/if}
  {/if}
  <a class="back" href="/admin/transparency">Transparency report</a>
  <a class="back" href="/admin/supervision">Who supervises the professionals</a>
  <a class="back" href="/admin/invites">Links to join as a moderator</a>
  <a class="back" href="/admin/access">Who has access</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; text-decoration: underline; cursor: pointer; }
  form.fields { padding: 4px 0 14px; }
  .tick { flex-direction: row; align-items: center; gap: 10px; min-height: 48px; }
  .tick input { width: 24px; min-height: 24px; flex: none; }
  form p a { display: inline-block; padding: 12px 0; color: var(--ink); }
</style>
