<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const day = (at: string) => FMT_DAY.format(new Date(at));
  const ROLE = { admin: 'Admins', moderator: 'Moderators', expert: 'Professionals' } as Record<string, string>;
  const FOUND = { same: 'still registered', changed: 'the entry had changed', missing: 'not found on the register' };
  const due = $derived(data.staff.filter((s) => s.check?.due));
  const shown = $derived(form && 'shown' in form ? form.shown : undefined);
</script>

<!-- AD-03 Access review and AD-05 Credential re-check queue, in part (F171). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Who has access</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-03">
  <h1>Who has access</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.saved}<p class="box" role="status">Saved. His next check is due in {data.months} months.</p>{/if}
  {#if data.down}
    <p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Registrations to look up again</h2>
    <p>Every {data.months} months a person looks up each professional on the council's own register.</p>
    {#each due as s (s.id)}
      <section class="line" aria-labelledby="d-{s.id}" data-due={s.handle}>
        <h3 id="d-{s.id}">{s.handle}</h3>
        <p>{s.check?.on ? `Last checked ${day(s.check.on)}.` : 'No check is on record.'}{s.check?.result && s.check.result !== 'same' ? ` Then: ${FOUND[s.check.result]}. ${s.check.note}` : ''}</p>
        {#if shown?.id === s.id}<p class="box" role="status">Registration number: <b>{shown.number}</b></p>
        {:else if s.check?.hasNumber}
          <form method="POST" action="?/show" class="fields"><input type="hidden" name="id" value={s.id} /><label>Why you need his number (written down)<input name="why" required maxlength="200" /></label><button>Show the number of {s.handle}</button></form>
        {:else}<p>He gave no registration number.</p>{/if}
        <form method="POST" action="?/check" class="fields"><input type="hidden" name="id" value={s.id} />
          <fieldset><legend>What the register says</legend>{#each Object.entries(FOUND) as [v, w] (v)}<label class="tick"><input type="radio" name="result" value={v} required /> {w[0].toUpperCase() + w.slice(1)}</label>{/each}</fieldset>
          <label>Note (never the number)<input name="note" required maxlength="300" /></label>
          <button>Save the check of {s.handle}</button></form>
      </section>
    {:else}<p>Nothing is due.</p>{/each}
    <p>If he is not on the register, tell the operator today. Nothing happens to his account by itself.</p>

    {#each ['admin', 'moderator', 'expert'] as role (role)}
      {@const list = data.staff.filter((s) => s.role === role)}
      <h2>{ROLE[role]} ({list.length})</h2>
      {#if list.length}<ul class="rows">{#each list as s (s.id)}<li>
        <b>{s.handle}</b>
        <span>{s.lastUsed ? `Last used ${day(s.lastUsed)}` : `Never used. Opened ${day(s.since)}`}. Second step {s.secondStep ? 'on' : 'not set up'}.{s.check ? ` ${s.check.on ? `Registration checked ${day(s.check.on)}${s.check.result ? `: ${FOUND[s.check.result]}` : ''}.` : 'Registration check not on record.'}` : ''}</span>
        {#if s.quiet}<span><b>Not used in {data.quietDays} days.</b> Ask if this person still needs it.</span>{/if}
      </li>{/each}</ul>{:else}<p>Nobody.</p>{/if}
    {/each}
    <p>Roles can't be taken away on this page yet. Tell the operator.</p>
  {/if}
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .line { display: flex; flex-direction: column; gap: 10px; border-bottom: 1px solid var(--line); padding-bottom: 14px; }
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 2px; padding: 10px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
