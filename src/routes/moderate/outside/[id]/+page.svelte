<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const o = $derived(data.one), at = (d: string) => FMT_DATE_TIME.format(new Date(d));
  const KINDS: Record<string, string> = { child: 'A child', vulnerable: 'An older or disabled person', sexual: 'A sexual crime', child_images: 'Pictures of child abuse' };
</script>

<!-- N55, one of them (L980). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ all of it. Server-only (csr = false). -->
<svelte:head><title>Does it need a report?</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N55">
  <h1>{o?.decision ? 'What was decided' : 'Does it need a report?'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !o}<p class="box">{data.shut}</p>
  {:else}
    <p><b>{KINDS[o.kind]}</b>. Written by {o.by ?? 'a colleague who left'}, {at(o.at)}.</p>
    <h2>What is known</h2>
    <p class="words">{o.facts}</p>
    {#if o.decision}
      <h2>The decision</h2>
      <p><b>{o.decision === 'report' ? 'A person reports it' : 'No report'}</b>. Decided by {o.decidedBy ?? 'a colleague who left'}, {at(o.decidedAt!)}.</p>
      {#if o.who}<p>Who reports it: {o.who}</p>{/if}
      <p class="words">{o.why}</p>
      {#if o.decision === 'report'}<p>MCSA sent nothing. That person makes the report, outside this app.</p>{/if}
    {:else}
      <h2>Your decision</h2>
      <p>Who must report, and by when, is still with our lawyer. If you are not sure, talk to an admin before you decide. <b>MCSA sends nothing</b>, and he is not told by the app.</p>
      <form method="POST" action="?why={encodeURIComponent(data.why)}" class="fields">
        <label class="tick"><input type="radio" name="decision" value="report" required checked={form?.decision === 'report'} /> A person reports it</label>
        <label>Who reports it (if somebody does)<input name="by" maxlength={data.byMost} value={form?.by ?? ''} /></label>
        <label class="tick"><input type="radio" name="decision" value="no_report" checked={form?.decision === 'no_report'} /> No report</label>
        <label>Why<textarea name="note" rows="4" required maxlength={data.whyMost}>{form?.note ?? ''}</textarea></label>
        <button>Save the decision</button>
      </form>
      <p>It can't be changed after you save. Your name is kept with it.</p>
    {/if}
  {/if}
  <a class="back" href="/moderate/outside">Back to Outside help</a>
</main>

<style>
  .words { white-space: pre-wrap; overflow-wrap: anywhere; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .tick input { width: 24px; height: 24px; min-height: 0; flex: none; }
</style>
