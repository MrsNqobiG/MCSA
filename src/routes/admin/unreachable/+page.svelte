<!-- F283: requests for help that nobody can reach. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ Plain words. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const WHY = {
    held: 'A professional has it.',
    contact: 'A professional made contact. Only a professional can close it.',
    alerts: 'Its alerts have not all gone out yet, to the people on call and to the backup.',
    wait: 'It has to be quiet for a while longer first.'
  };
</script>

<svelte:head><title>Requests nobody can reach · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="AD-UNREACHABLE">
  <h1>Requests nobody can reach</h1>
  <p class="lede">A man asked for help and nobody can write to him here: he sent it without his name, or he deleted his account. These stay with the professionals on call until somebody closes them.</p>
  <p>You can close one only when nobody has it, nobody made contact, all its alerts have gone out, and it has been quiet for {data.waitHours} hours after that.</p>
  {#if data.lead}<p data-lead-name>Clinical lead: {data.lead}. This names who is alerted. It signs nothing.</p>{/if}
  {#if !data.on}<p><strong>Closing is switched off</strong> until a clinician has agreed to these rules. You can only look.</p>{/if}
  {#if form?.message}<p role={form.bad ? 'alert' : 'status'}>{form.message}</p>{/if}
  {#if data.rows.length}
    <ul>{#each data.rows as r, i (r.id)}
      <li>
        <p>{r.gone ? 'He deleted his account.' : 'Sent without a name.'}</p>
        <p class="lk-meta">{r.when} · {r.id.slice(0, 8)}</p>
        {#if r.why}<p>{WHY[r.why]}</p>
        {:else if data.on}<form method="POST" action="?/close">
          <input type="hidden" name="id" value={r.id}>
          <label for="r-{i}">Why you are closing it (nothing that says who he is)</label>
          <textarea id="r-{i}" name="reason" rows="3" maxlength={data.maxLetters} required defaultValue={form?.bad && form.id === r.id ? form.reason : ''}></textarea>
          <button class="lk-btn">Close this request</button>
        </form>
        {:else}<p>Ready to be closed once closing is switched on.</p>{/if}
      </li>
    {/each}</ul>
    {#if data.total > data.rows.length}<p>These are the {data.rows.length} oldest of {data.total}.</p>{/if}
  {:else}<p>There are none.</p>{/if}
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  p { margin: 0; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li, form { display: flex; flex-direction: column; gap: 10px; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
