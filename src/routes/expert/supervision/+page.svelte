<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const at = (s: string) => WHEN.format(new Date(s));
  const DID: Record<string, string> = { flagged: 'Flagged. The clinical lead can open that conversation now.', unflagged: 'The flag is off. The clinical lead can’t open it any more.', booked: 'Booked.', letgo: 'Your time is free again.', asked: 'Asked. The clinical lead sees that you asked, and nothing else.', unasked: 'Taken back.' };
</script>

<!-- N48 Supervision (F267). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ ⟦LEGAL-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Supervision</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N48">
  <h1>Supervision</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.did && DID[data.did]}<p class="box" role="status">{DID[data.did]}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    {#if data.lead === 'me'}<p>You supervise the professionals.</p><a class="back" href="/expert/supervision/lead">What they flagged, and your times</a>
    {:else if data.lead}<p>The clinical lead supervises the professionals. You choose what the clinical lead sees.</p>
    {:else}<p class="box">Nobody supervises the professionals yet. You can flag a conversation, but nobody can open it until two admins have given somebody the job.</p>{/if}

    <h2>Conversations you hold</h2>
    <p>Flag one and the clinical lead can read it, after writing why. No name is shown, but what the man wrote may give it away. Each reading is in the log, and the man can see that it happened. Take the flag off and it closes.</p>
    {#if data.held.length}<ul class="rows">{#each data.held as h (h.ticketId)}<li data-held>
      <h3>Taken on {at(h.since)}</h3>
      {#if h.flag}
        <p><b>Flagged:</b> {data.topics[h.flag.topic]}. {h.flag.openedAt ? `Last opened ${at(h.flag.openedAt)}.` : 'Not opened yet.'}</p>
        <form method="POST" action="?/unflag"><input type="hidden" name="id" value={h.ticketId} /><button class="ghost" aria-label="Take the flag off, taken on {at(h.since)}">Take the flag off</button></form>
      {:else}<form method="POST" action="?/flag" class="fields"><input type="hidden" name="id" value={h.ticketId} />
        <label>What do you want help with?<select name="topic" required><option value="">Pick one</option>{#each Object.entries(data.topics) as [k, v] (k)}<option value={k}>{v}</option>{/each}</select></label>
        <button aria-label="Flag it for supervision, taken on {at(h.since)}">Flag it for supervision</button></form>{/if}
    </li>{/each}</ul>{:else}<p>You hold no conversation now.</p>{/if}

    {#if data.lead !== 'me'}
      <h2>Book supervision</h2>
      {#if data.times.length}<ul class="rows">{#each data.times as t (t.id)}<li data-time={t.mine ? 'mine' : 'free'}>
        <h3>{at(t.at)}</h3><p>{t.minutes} minutes. {t.how}{t.mine ? '. Booked by you.' : ''}</p>
        {#if t.mine}<form method="POST" action="?/letgo"><input type="hidden" name="id" value={t.id} /><button class="ghost" aria-label="Let it go, {at(t.at)}">Let it go</button></form>
        {:else}<form method="POST" action="?/book"><input type="hidden" name="id" value={t.id} /><button aria-label="Book it, {at(t.at)}">Book it</button></form>{/if}
      </li>{/each}</ul>{:else}<p>{data.lead ? 'No free times now. The clinical lead puts them here.' : 'There are no times while nobody supervises.'}</p>{/if}

      <h2>Support for you</h2>
      <p>{data.support}</p>
      <form method="POST" action="?/support"><input type="hidden" name="want" value={data.asked ? 'no' : 'yes'} /><button class="ghost">{data.asked ? 'Take it back' : 'Ask for a talk'}</button></form>
      {#if data.asked}<p>{data.lead ? 'You asked. The clinical lead sees that, and nothing else.' : 'You asked. Nobody sees it until somebody supervises.'}</p>{/if}
    {/if}
  {/if}
  <a class="back" href="/expert/huddle">The professionals’ huddle</a>
  <a class="back" href="/expert">Back to the queue</a>
</main>

<style>
  .rows { list-style: none; padding: 0; margin: 0; }
  .plain-page .rows li { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; overflow-wrap: anywhere; }
</style>
