<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (s: string | Date) => WHEN.format(new Date(s));
  const typed = $derived((form && 'typed' in form ? form.typed : {}) as Record<string, string>);
  const DID: Record<string, string> = { time: 'Your time is up. Professionals can book it.', off: 'That time is gone. If somebody had booked it, he is told.', spoken: 'Taken off the list.', cap: 'Saved. It counts from now on.' };
</script>

<!-- N48, the clinical lead's side (F267). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ ⟦LEGAL-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Supervising the professionals</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N48-lead">
  <h1>Supervising the professionals</h1>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{:else if !form && data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if !data.lead}<p>Only the person who supervises the professionals can use this page. Two admins give somebody that job.</p>
  {:else}
    {#if form && 'messages' in form && form.messages}
      <section class="words" aria-labelledby="words" data-words><h2 id="words">What was said</h2>
        {#if form.messages.length}<ul class="rows">{#each form.messages as m, i (i)}<li><h3>{m.role === 'member' ? 'Him' : 'The professional'}, {at(m.at)}</h3><p class="msg">{m.text}</p></li>{/each}</ul>{:else}<p>Nobody has written yet.</p>{/if}
        <p>These words are gone when you leave this page. To read them again, write why again.</p></section>
    {/if}
    <h2>Flagged for you</h2>
    <p>You support the professional. You don’t write to the man from here. If you think he is in danger now, reach the professional at once, the way you two agreed. The app can’t call him for you.</p>
    {#if data.flagged.length}<ul class="rows">{#each data.flagged as f (f.ticketId)}<li data-flagged={f.pro}>
      <h3>{f.pro}: {data.topics[f.topic]}</h3><p>Flagged {at(f.at)}.{f.openedAt ? ` You last opened it ${at(f.openedAt)}.` : ''}</p>
      <form method="POST" action="?/open" class="fields"><input type="hidden" name="id" value={f.ticketId} /><label>Why do you open it now? (logged)<input name="why" required maxlength={data.most} /></label><button aria-label="Open it, flagged by {f.pro} {at(f.at)}">Open it</button></form>
    </li>{/each}</ul>{:else}<p>Nothing is flagged now.</p>{/if}

    <h2>Who wants to talk</h2>
    {#if data.support.length}<ul class="rows">{#each data.support as s (s.id)}<li data-support={s.handle}><h3>{s.handle}</h3><p>Asked {at(s.at)}, for himself. It is his choice what he tells you.</p>
      <form method="POST" action="?/spoken"><input type="hidden" name="id" value={s.id} /><button class="ghost" aria-label="We have spoken: {s.handle}">We have spoken</button></form></li>{/each}</ul>{:else}<p>Nobody has asked.</p>{/if}

    <h2>Your times</h2>
    {#if data.times.length}<ul class="rows">{#each data.times as t (t.id)}<li data-time><h3>{at(t.at)}</h3><p>{t.minutes} minutes. {t.how}. {t.by ? `Booked by ${t.by}.` : 'Free.'}</p>
      <form method="POST" action="?/off"><input type="hidden" name="id" value={t.id} /><button class="ghost" aria-label="Take it away, {at(t.at)}">Take it away</button></form></li>{/each}</ul>{:else}<p>No times yet.</p>{/if}
    <h3>Add a time</h3>
    <form method="POST" action="?/time" class="fields">
      <label>Day and time (South African time)<input type="datetime-local" name="from" required value={typed.from ?? ''} /></label>
      <label>How many minutes<input type="number" name="minutes" inputmode="numeric" required min="15" max="180" value={typed.minutes ?? '45'} /></label>
      <label>How you meet (no numbers or links)<input name="how" required maxlength={data.howMost} value={typed.how ?? ''} /></label>
      <button>Add this time</button></form>

    {#if data.cap}<h2>How many men one professional has in hand</h2>
      <p>At most {data.cap.most}. {data.cap.set ? `Set ${at(data.cap.set)}.` : 'Nobody has set this yet: it is a stand-in number until you do.'} At that number, new men can’t ask him for a session. The men he already sees still can, and help requests always go out.</p>
      <form method="POST" action="?/cap" class="fields"><label>At most<input type="number" name="most" inputmode="numeric" required min={data.capLeast} max={data.capMost} value={data.cap.most} /></label><button>Save this number</button></form>
      {#if data.hands.length}<ul class="rows">{#each data.hands as h (h.handle)}<li data-hands={h.handle}><h3>{h.handle}: {h.men + (h.requests ?? 0)} of {h.most}{h.full ? ', full' : ''}</h3><p>{h.men === 1 ? '1 man' : `${h.men} men`} in sessions. {h.requests === null ? 'We could not count the help requests held.' : h.requests === 1 ? '1 help request held.' : `${h.requests} help requests held.`}</p></li>{/each}</ul>{/if}{/if}
  {/if}
  <a class="back" href="/expert/supervision">Supervision</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .plain-page .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; overflow-wrap: anywhere; }
  .msg { white-space: pre-wrap; }
</style>
