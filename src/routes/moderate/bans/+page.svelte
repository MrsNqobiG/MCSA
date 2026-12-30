<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  const act = (what: string) => (data.pages > 1 ? `?pages=${data.pages}&/${what}` : `?/${what}`); // a no keeps the older ones on his page (F494)
  const at = (s: string) => FMT_DATE_TIME.format(new Date(s));
  const DID: Record<string, string> = { yes: 'He is banned, signed out, and told why.', no: 'You said no. The one who asked can read why.', back: 'Taken back. Nothing changed for him.', end: 'The ban is over. He is told.', look: 'Your answer is sent to him.' };
  const STATE = { waiting: 'Waiting for an admin', holds: 'Banned', over: 'Over', refused: 'An admin said no', withdrawn: 'Taken back' };
</script>

<!-- MD-10 Bans (F200). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Bans</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-10">
  <h1>Bans</h1>
  <p>A moderator asks, from a report. One admin decides, and never the one who asked. The man can ask for one second look, which a different admin answers. A ban never closes Help.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if !form && data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if data.bans.length}
    {#if !data.admin}<p>These are the ones you asked for.</p>{/if}
    <ul class="rows">{#each data.bans as b (b.id)}<li id="b-{b.id}" data-ban={b.handle} data-state={b.state}>
      <h2>{b.handle}</h2>
      <p><b>{STATE[b.state]}.</b> Asked by {b.mine ? 'you' : (b.by ?? 'somebody whose account is gone')}, {at(b.at)}.{b.state !== 'waiting' && b.state !== 'withdrawn' && b.decidedAt ? ` Decided by ${b.decidedBy ?? 'an admin whose account is gone'}, ${at(b.decidedAt)}.` : ''}</p>
      <p>The rule: {b.reason}</p>
      {#if b.toHim}<p>The line to him: {b.toHim}</p>{/if}
      <p>Why a pause is not enough: {b.note}</p>
      <p>{b.told ? `Told by staff before: ${b.told} ${b.told === 1 ? 'time' : 'times'}.` : 'Staff never told him anything before.'}</p>
      {#if b.decisionNote}<p>Why the admin said no: {b.decisionNote}</p>{/if}
      {#if b.state === 'waiting'}
        {#if b.mine}<p>{data.admin ? 'A different admin must decide this.' : 'An admin decides this.'}</p>
          <form method="POST" action={act('back')}><input type="hidden" name="id" value={b.id} /><button class="ghost" aria-label="Take it back: {b.handle}">Take it back</button></form>
        {:else if data.admin}
          <p>If you say yes, he is signed out at once. He reads the rule and the line, not your name.</p>
          <form method="POST" action={act('yes')}><input type="hidden" name="id" value={b.id} /><button aria-label="Yes, ban him: {b.handle}">Yes, ban him</button></form>
          <form method="POST" action={act('no')} class="fields"><input type="hidden" name="id" value={b.id} /><label>Why not (the one who asked can read this)<input name="note" required maxlength={data.most} /></label><button class="ghost" aria-label="No ban for {b.handle}">No ban</button></form>
        {/if}
      {/if}
      {#if b.look}
        <h3>His second look</h3>
        {#if data.admin}<p class="words">{b.look.words ?? 'What he wrote can\'t be read just now.'}</p>{/if}
        <p>Asked {at(b.look.at)}.{b.look.outcome ? ` ${b.look.outcome === 'stays' ? 'The ban stays' : 'The ban was ended'}: ${b.look.reason}` : ' It has no answer yet.'}</p>
        {#if b.look.mayAnswer}
          <form method="POST" action={act('look')} class="fields"><input type="hidden" name="id" value={b.id} />
            <fieldset><legend>Your answer about {b.handle}</legend>
              <label class="tick"><input type="radio" name="outcome" value="stays" required /> The ban stays</label>
              <label class="tick"><input type="radio" name="outcome" value="lifted" /> The ban ends now</label></fieldset>
            <label>Why (he reads this)<input name="note" required maxlength={data.most} /></label><button aria-label="Send the answer about {b.handle}">Send the answer</button></form>
        {:else if data.admin && !b.look.outcome && b.state === 'holds'}<p>You asked for this ban or agreed to it, so a different admin answers.</p>{/if}
      {/if}
      {#if data.admin && b.state === 'holds'}<form method="POST" action={act('end')}><input type="hidden" name="id" value={b.id} /><button class="ghost" aria-label="End this ban: {b.handle}">End this ban</button></form>{/if}
    </li>{/each}</ul>
    {#if data.next}<a class="back" href="/moderate/bans?pages={data.next}#b-{data.bans.at(-1)?.id}">Show older bans</a>{/if}
  {:else}<p>{data.admin ? 'Nobody has asked for a ban.' : 'You have not asked for a ban.'}</p>{/if}
  <a class="back" href="/moderate">Back to the reports</a>
  {#if data.admin}<a class="back" href="/admin">Back to the admin page</a>{/if}
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  .words { white-space: pre-wrap; }
  form.fields { padding: 4px 0 14px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  .tick { flex-direction: row; align-items: center; gap: 10px; min-height: 48px; }
  .tick input { width: 24px; min-height: 24px; flex: none; }
</style>
