<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const act = (what: string) => (data.pages > 1 ? `?pages=${data.pages}&/${what}` : `?/${what}`); // a no keeps the older ones on his page (F494)
  const day = (at: string) => FMT_DAY.format(new Date(at));
  const ROLE = { admin: 'Admins', moderator: 'Moderators', expert: 'Professionals' } as Record<string, string>;
  const FOUND = { same: 'still registered', changed: 'the entry had changed', missing: 'not found on the register' };
  const due = $derived(data.staff.filter((s) => s.check?.due));
  const words = (at: string, id: string) => (form && 'kept' in form && form.kept?.at === at && form.kept.id === id ? form.kept.words : ''); // F519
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
  {#if data.removed}<p class="box" role="status">Done. It holds from now, and the other admins are told.</p>{/if}
  {#if data.lifted}<p class="box" role="status">Lifted, and he is told. {data.lifted === 'approval' ? 'Another admin must now agree to give the role back.' : 'He is on the list of professionals whose papers a person checks.'}</p>{/if}
  {#if data.looked}<p class="box" role="status">Answered, and he is told.{data.looked === 'approval' ? ' Another admin must now agree to give the role back.' : data.looked === 'check' ? ' He is on the list of professionals whose papers a person checks.' : ''}</p>{/if}
  {#if data.down}
    <p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h2>Registrations to look up again</h2>
    <p>Every {data.months} months a person looks up each professional on the council's own register.</p>
    {#each due as s (s.id)}
      <section class="line" aria-labelledby="d-{s.id}" data-due={s.handle}>
        <h3 id="d-{s.id}">{s.handle}</h3>
        <p>{s.check?.on ? `Last checked ${day(s.check.on)}.` : 'No check is on record.'}{s.check?.result && s.check.result !== 'same' ? ` Then: ${FOUND[s.check.result]}. ${s.check.note}` : ''}</p>
        {#if s.check?.paper}<p>{s.check.paper.fresh ? 'He sent a newer paper' : 'His newest paper came'} on {day(s.check.paper.on)}. <a class="paper" href={`/api/verify/credentials/${s.check.paper.id}`} target="_blank" rel="noopener noreferrer">Open the paper of {s.handle}</a> (opening it is logged)</p>{/if}
        {#if shown?.id === s.id}<p class="box" role="status">Registration number: <b>{shown.number}</b></p>
        {:else if s.check?.hasNumber}
          <form method="POST" action="?/show" class="fields"><input type="hidden" name="id" value={s.id} /><label>Why you need his number (written down)<input name="why" required maxlength="200" value={words('show', s.id)} /></label><button>Show the number of {s.handle}</button></form>
        {:else}<p>He gave no registration number.</p>{/if}
        <form method="POST" action="?/check" class="fields"><input type="hidden" name="id" value={s.id} />
          <fieldset><legend>What the register says</legend>{#each Object.entries(FOUND) as [v, w] (v)}<label class="tick"><input type="radio" name="result" value={v} required /> {w[0].toUpperCase() + w.slice(1)}</label>{/each}</fieldset>
          <label>Note (he can read this; never the number)<input name="note" required maxlength="300" value={words('check', s.id)} /></label>
          <button>Save the check of {s.handle}</button></form>
      </section>
    {:else}<p>Nothing is due.</p>{/each}
    <p>Nothing happens to his account by itself. If he is not on the register, tell the operator today. An admin can stop his work under his name below, until a person has checked a newer paper.</p>

    {#each ['admin', 'moderator', 'expert'] as role (role)}
      {@const list = data.staff.filter((s) => s.role === role)}
      <h2>{ROLE[role]} ({list.length})</h2>
      {#if list.length}<ul class="rows">{#each list as s (s.id)}<li>
        <b>{s.handle}</b>
        <span>{s.lastUsed ? `Last used ${day(s.lastUsed)}` : `Never used. Opened ${day(s.since)}`}. Second step {s.secondStep ? 'on' : 'not set up'}.{s.check ? ` ${s.check.on ? `Registration checked ${day(s.check.on)}${s.check.result ? `: ${FOUND[s.check.result]}` : ''}.` : 'Registration check not on record.'}` : ''}</span>
        {#if data.leaving[s.id]}<span><b>Steps back on {day(data.leaving[s.id])}.</b></span>{/if}
        {#if s.quiet}<span><b>Not used in {data.quietDays} days.</b> Ask if this person still needs it.</span>{/if}
        {#if s.id === data.me}<span>This is you. Only another admin can take your role away.</span>
        {:else}<details open={!!words('remove', s.id)}><summary>Stop or end the role of {s.handle}</summary>
          <form method="POST" action="?/remove" class="fields"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="was" value={s.role} />
            <p>This happens at once. {s.handle} is signed out and gets no more staff alerts.{s.role === 'expert' ? ' Men with a session booked are told it can\'t happen.' : ''} The other admins are told. {s.role === 'expert' ? 'A person must check him again before he can come back.' : 'Giving it back needs two admins.'}</p>
            <fieldset><legend>What happens to {s.handle}?</legend>
              <label class="tick"><input type="radio" name="kind" value="paused" required /> Stop for now</label>
              {#if s.role === 'expert'}<label class="tick"><input type="radio" name="kind" value="lapsed" required /> His registration lapsed</label>{/if}
              <label class="tick"><input type="radio" name="kind" value="ended" required /> End the role</label></fieldset>
            <label>Why ({s.handle} and the other admins can read this)<input name="reason" required maxlength={data.most} value={words('remove', s.id)} /></label><button>Save this for {s.handle}</button></form></details>{/if}
      </li>{/each}</ul>{:else}<p>Nobody.</p>{/if}
    {/each}
    <h2>Bring somebody in</h2>
    <ul class="rows" data-part="bring-in">
      <li><b>A moderator</b><span>By a link that works once. A second admin agrees before the role starts.</span><a class="paper" href="/admin/invites">Invite a moderator</a></li>
      <li><b>A professional</b><span>He signs up himself and sends his papers. A person checks them before any man can find him.</span><a class="paper" href="/verify">Professionals waiting for a check</a></li>
      <li><b>A partner</b><span>By a link, after two admins agreed.</span><a class="paper" href="/admin/partners">Partners</a></li>
      <li><b>A grootman</b><span>There is no way to apply yet. The operator has not decided who may.</span></li>
    </ul>
    <a class="back" href="/admin/approvals">Give somebody a staff role</a>
    <a class="back" href="/admin/supervision">Who supervises the professionals</a>
    <h2>Roles stopped or ended</h2>
    {#if data.taken.length}<ul class="rows">{#each data.taken as t (t.id)}<li id="t-{t.id}"><b>{t.handle}</b><span>Was {t.was}. {day(t.at)}, by {t.by ?? 'an admin whose account is gone'}.</span><span>{t.kind === 'ended' ? 'Ended.' : t.kind === 'lapsed' ? 'Stopped: his registration lapsed.' : 'Stopped for now.'} Reason: {t.reason}</span>{#if t.back}<span><b>{t.back.how === 'paper' ? 'He sent a newer paper' : 'Lifted'} on {day(t.back.at)}.</b>{t.back.reason ? ` ${t.back.reason}` : ' A person checks him before he comes back.'}</span>{/if}{#if t.look}<div class="look"><b>He asks for a second look. {day(t.look.at)}.</b><span class="said">{t.look.words ?? 'His words could not be read.'}</span>
        {#if t.look.outcome}<span><b>{t.look.outcome === 'stays' ? 'The decision stays.' : 'The decision changes.'}</b> {t.look.answer}{t.look.answeredBy ? ` (${t.look.answeredBy})` : ''}</span>
        {:else if t.back}<span>It needs no answer now.</span>
        {:else if t.look.mine}<span>You took this role away, so a different admin answers.</span>
        {:else}<form method="POST" action={act('look')} class="fields"><input type="hidden" name="id" value={t.id} />
          <fieldset><legend>What do you decide about {t.handle}?</legend><label class="tick"><input type="radio" name="outcome" value="stays" required /> It stays</label><label class="tick"><input type="radio" name="outcome" value="changes" required /> It changes</label></fieldset>
          <p>{t.was === 'professional' ? 'If it changes, a person checks the papers again before anything opens.' : 'If it changes, yet another admin must agree to give the role back.'}</p>
          <label>Why (he reads this)<input name="reason" required maxlength={data.most} value={words('look', t.id)} /></label><button aria-label="Send the answer to {t.handle}">Send the answer</button></form>{/if}</div>{/if}
        {#if t.canLift}<details open={!!words('lift', t.id)}><summary>Lift the stop on {t.handle}</summary><form method="POST" action={act('lift')} class="fields"><input type="hidden" name="id" value={t.id} />
          <p>{t.was === 'professional' ? 'A person checks his papers again before anything opens for him.' : 'Another admin must agree before the role comes back.'}</p>
          <label>Why ({t.handle} reads this)<input name="reason" required maxlength={data.most} value={words('lift', t.id)} /></label><button>Lift the stop on {t.handle}</button></form></details>{/if}</li>{/each}</ul>
      {#if data.next}<a class="back" href="/admin/access?pages={data.next}#t-{data.taken.at(-1)?.id}">Show older ones</a>{/if}{:else}<p>None.</p>{/if}
  {/if}
  <a class="back" href="/admin/roles">What each role can see</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .paper { display: inline-flex; align-items: center; min-height: 48px; }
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
