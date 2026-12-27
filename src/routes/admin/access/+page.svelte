<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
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
<PlainForms />
<main class="plain-page" data-screen-code="AD-03">
  <h1>Who has access</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.saved}<p class="box" role="status">Saved. His next check is due in {data.months} months.</p>{/if}
  {#if data.removed}<p class="box" role="status">Done. The role is taken away, and the other admins are told.</p>{/if}
  {#if data.paused}<p class="box" role="status">{data.paused === 'open' ? 'Done. The access is paused, and the other admins are told. It has no end date: an admin ends it below.' : data.paused === 'back' ? 'Done. The access is back, and the moderator is told.' : 'Done. The role has ended, and the person is told.'}</p>{/if}
  {#if data.looked}<p class="box" role="status">Answered, and he is told.{data.looked === 'back' ? ' The access is back.' : data.looked === 'approval' ? ' Another admin must now agree to give the role back.' : data.looked === 'check' ? ' He is on the list of professionals whose papers a person checks.' : ''}</p>{/if}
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
          <label>Note (he can read this; never the number)<input name="note" required maxlength="300" /></label>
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
        {#if data.leaving[s.id]}<span><b>Steps back on {day(data.leaving[s.id])}.</b></span>{/if}
        {#if s.quiet}<span><b>Not used in {data.quietDays} days.</b> Ask if this person still needs it.</span>{/if}
        {#if s.id === data.me}<span>This is you. Only another admin can take your role away.</span>
        {:else}{#if s.role === 'moderator'}<details><summary>Pause the access of {s.handle}</summary>
          <form method="POST" action="?/pause" class="fields"><input type="hidden" name="id" value={s.id} />
            <p>This happens at once. {s.handle} is signed out, opens no staff page and gets no staff alerts. What {s.handle} was busy with is free for the others. The other admins are told. Only a different admin can give the access back.</p>
            <label>Why you pause {s.handle} ({s.handle} and the other admins can read this)<input name="reason" required maxlength={data.most} /></label><button>Pause the access</button></form></details>{/if}
          <details><summary>Take the role away from {s.handle}</summary>
          <form method="POST" action="?/remove" class="fields"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="was" value={s.role} />
            <p>This happens at once. {s.handle} is signed out and gets no more staff alerts.{s.role === 'expert' ? ' Men with a session booked are told it can\'t happen.' : ''} The other admins are told. Giving it back needs two admins.</p>
            <label>Why you take the role away from {s.handle} ({s.handle} and the other admins can read this)<input name="reason" required maxlength={data.most} /></label><button>Take the role away</button></form></details>{/if}
      </li>{/each}</ul>{:else}<p>Nobody.</p>{/if}
    {/each}
    <a class="back" href="/admin/approvals">Give somebody a staff role</a>
    <a class="back" href="/admin/supervision">Who supervises the professionals</a>
    <h2>Paused, and roles taken away</h2>
    {#if data.taken.length}<ul class="rows">{#each data.taken as t (t.id)}<li><b>{t.handle}</b><span>Was {t.was}. {day(t.at)}, by {t.by ?? 'an admin whose account is gone'}.</span><span>Reason: {t.reason}</span>{#if t.pause === 'open'}<span><b>Access is paused.</b></span>
        <details><summary>End the pause of {t.handle}</summary><form method="POST" action="?/endPause" class="fields"><input type="hidden" name="id" value={t.id} />
          {#if t.mine}<p>You paused {t.handle}, so only a different admin can give the access back. You can end the role.</p>{/if}
          <fieldset><legend>What happens?</legend>{#if !t.mine}<label class="tick"><input type="radio" name="outcome" value="back" required /> Give the access back</label>{/if}<label class="tick"><input type="radio" name="outcome" value="ended" required /> End the role</label></fieldset>
          <label>Why ({t.handle} can read this)<input name="reason" required maxlength={data.most} /></label><button aria-label="Save for {t.handle}">Save</button></form></details>
        {:else if t.pause}<span>{t.pause === 'back' ? 'It was a pause. The access was given back.' : 'It was a pause. It is over.'}</span>{/if}{#if t.look}<div class="look"><b>He asks for a second look. {day(t.look.at)}.</b><span class="said">{t.look.words ?? 'His words could not be read.'}</span>
        {#if t.look.outcome}<span><b>{t.look.outcome === 'stays' ? 'The decision stays.' : 'The decision changes.'}</b> {t.look.answer}{t.look.answeredBy ? ` (${t.look.answeredBy})` : ''}</span>
        {:else if t.look.mine}<span>You took this role away, so a different admin answers.</span>
        {:else}<form method="POST" action="?/look" class="fields"><input type="hidden" name="id" value={t.id} />
          <fieldset><legend>What do you decide about {t.handle}?</legend><label class="tick"><input type="radio" name="outcome" value="stays" required /> It stays</label><label class="tick"><input type="radio" name="outcome" value="changes" required /> It changes</label></fieldset>
          <p>{t.pause === 'open' ? 'If it changes, the access is back at once.' : t.was === 'professional' ? 'If it changes, a person checks the papers again before anything opens.' : 'If it changes, yet another admin must agree to give the role back.'}</p>
          <label>Why (he reads this)<input name="reason" required maxlength={data.most} /></label><button aria-label="Send the answer to {t.handle}">Send the answer</button></form>{/if}</div>{/if}</li>{/each}</ul>{:else}<p>None.</p>{/if}
  {/if}
  <a class="back" href="/admin/roles">What each role can see</a>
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
  .look { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; }
  .said { white-space: pre-line; }
</style>
