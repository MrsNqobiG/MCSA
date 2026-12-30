<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import PartnerForm from '$lib/PartnerForm.svelte';
  import PartnerFacts from '$lib/PartnerFacts.svelte';
  import { STATE } from '$lib/partner-says';
  let { data, form } = $props();
  const p = $derived(data.p), typed = $derived(p && !p.hasSignIn), canSay = $derived(p?.status === (typed ? 'draft' : 'waiting')), how = $derived(form && 'how' in form ? form.how : undefined);
  const DID: Record<string, string> = { saved: 'Saved. Men do not see it yet.', live: 'It is live. Men can see it now.', stopped: 'Done. Men do not see it.', open: 'It can be changed again. Men do not see it.' };
</script>

<!-- CP-01 the check, CP-02 the listing an admin types in (F268). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>{p?.name ?? 'A community partner'}</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code={typed ? 'CP-02' : 'CP-01'}>
  <h1>{p?.name ?? 'A community partner'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if !p}<p class="box" role="alert">This partner could not be loaded. Open it again in a moment.</p>
  {:else}
    <p data-state={p.status}>{STATE[p.status]}.{typed ? ' Typed in by the team.' : ''}</p>
    {#if data.events && p.status !== 'live'}<p class="box" data-events={data.events}>{data.events === 1 ? 'An event' : `${data.events} events`} this partner was to run {data.events === 1 ? 'is' : 'are'} still to come. Men are not told. <a href="/admin/events">Look, and call off what should not go on</a>.</p>{/if}
    {#if typed && p.status === 'draft'}
      <h2>The listing</h2>
      <form method="POST" action="?/save" class="fields"><PartnerForm k={form && 'kept' in form && form.kept ? form.kept : p} version={p.version} most={data.most} languages={data.languages} provinces={data.provinces} /><button class="ghost">Save the draft</button></form>
    {:else}<PartnerFacts {p} />{/if}
    {#if p.checkedWho}<h2>How we checked</h2><p class="msg">{p.checkedWho}</p>{#if p.checkedBody}<p class="msg">{p.checkedBody}</p>{/if}{/if}
    {#if canSay}
      <h2>Your check</h2>
      {#if typed}<p>Save the draft first. What you put on the list is what was saved last.</p>{:else}<p>{p.agreed && p.trained ? 'The partner signed how partners work here, and read what to do when a man is not well.' : 'The partner must sign and read the words again: they changed. Send it back.'}</p>{/if}
      <form method="POST" action="?/yes" class="fields">
        <input type="hidden" name="version" value={p.version} />
        <label>How did you check who this is?<textarea name="who" rows="3" required maxlength={data.most.how}>{how?.who ?? ''}</textarea></label>
        <p>Say what you did, like “I met him at his church”. Don’t write an ID number or a phone number, and keep no copy of a document. The partner can read this.</p>
        {#if p.body}<label>How did you check with {p.body}?<textarea name="checked" rows="3" required maxlength={data.most.how}>{how?.checked ?? ''}</textarea></label>{/if}
        {#if typed}<label class="tick"><input type="checkbox" name="agreed" value="yes" required /> The partner read “How partners work here” and “When a man is not well”, and agreed to be listed.</label>{/if}
        <button>Put it on the list</button>
      </form>
    {/if}
    {#if p.status === 'waiting' || p.status === 'live'}
      <h2>{p.status === 'live' ? 'Take it off' : 'Not yet'}</h2>
      <form method="POST" action="?/stop" class="fields"><label>Why{p.hasSignIn ? ' (the partner reads this)' : ' (other admins read this)'}<textarea name="note" rows="3" required maxlength={data.most.note}>{form && 'note' in form ? form.note : ''}</textarea></label><button class="ghost">{p.status === 'live' ? 'Take it off the list' : 'Send it back with the note'}</button></form>
      {#if p.status === 'live'}<p>Men stop seeing it, and any lesson the partner wrote here, at once.</p>{/if}
    {/if}
    {#if p.note && (p.status === 'off' || p.status === 'returned')}<h2>Why it came off or back</h2><p class="msg">{p.note}</p>{/if}
    {#if typed ? p.status === 'live' || p.status === 'off' : p.status === 'off'}<form method="POST" action="?/open"><button class="ghost">{typed ? 'Take it off, to change it' : 'Let the partner send it again'}</button></form>{/if}
  {/if}
  <a class="back" href="/admin/partners">Community partners</a>
</main>

<style>
  textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; } .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
