<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  // L402. Staff surface: plain words. No help request's words are ever shown here: id, age, tier and state only.
  let { data, form } = $props();
  const FMT = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short' });
  const when = (iso: string) => FMT.format(new Date(iso));
  // ⟦COPY-UNREVIEWED⟧ L402
  const ERR: Record<string, string> = {
    bad_reason: 'Write a reason of 10 to 300 characters: why nobody can reach him.',
    not_found: 'That request was not found.',
    reachable: 'This request names an account, so it is not closed from this page. Only an expert who claimed it can close it, after recording contact.',
    being_worked: 'An expert is holding this request now. It was not closed.',
    contacted: 'Someone recorded contact with him on this request. Only the expert who reached him closes it. It was not closed.',
    too_soon: 'Not yet: an urgent request must first go to the backup team, and every request must wait the set time after its last alert. It was not closed.',
    held: 'Your account is on hold, so you cannot close requests. It was not closed.',
    closed: 'This request is already closed.'
  };
</script>

<svelte:head><title>Requests nobody can reach</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Requests nobody can reach</h1>
  <p class="lead">These help requests name no account: they were sent signed out, or by a man who did not agree to his account being linked, or kept without his name when he deleted his account. Nobody can reply to him in the app. An expert can still close one after reaching him another way; otherwise it can wait in the queue with no end.</p>
  <p class="note" role="note">You can close one only when the alerts have run out: nobody holds it, nobody recorded contact, an urgent one has already gone to the backup team, and the set waiting time since its last alert has passed. Closing is final. Your reason is kept, encrypted, with the request; the audit log records that you closed it. Whether and when such a request may be closed, and the waiting time, are waiting for a clinician's sign-off.</p>

  {#if form?.closed}<p class="ok" role="status">Closed as not reachable.</p>{/if}
  {#if form?.error}<p class="err" role="alert">{ERR[form.error] ?? 'It was not closed.'}</p>{/if}

  {#if form?.confirm}
    <form method="POST" action="?/close" class="confirm">
      <p><strong>Close request {form.confirm.ticketId.slice(0, 8)} as not reachable?</strong> This cannot be undone.</p>
      <p class="reason">Your reason: {form.confirm.reason}</p>
      <input type="hidden" name="ticketId" value={form.confirm.ticketId} />
      <input type="hidden" name="reason" value={form.confirm.reason} />
      <input type="hidden" name="confirmed" value="yes" />
      <button class="primary">Yes, close it</button>
      <a class="keep" href="/admin/tickets">No, keep it open</a>
    </form>
  {/if}

  <p class="count" role="status">{data.total === 0 ? 'No open request names no account.' : `${data.total} open request${data.total === 1 ? '' : 's'} name no account. Page ${data.page} of ${data.pages}, newest first.`}</p>
  {#if data.tickets.length > 0}
    <ul class="list">
      {#each data.tickets as t (t.id)}
        <li>
          <p><span class="id">Request {t.id.slice(0, 8)}</span> · raised {when(t.createdAt)} · {t.tier === 1 ? 'urgent (Tier 1)' : t.tier ? `Tier ${t.tier}` : 'not yet assessed, alerted as urgent'} · {t.beingWorked ? 'an expert holds it now' : t.contacted ? 'contact was recorded' : t.closable ? 'alerts have run out: you may close it' : 'alerts still running or waiting time not passed'}</p>
          {#if t.closable}
            <form method="POST" action="?/close">
              <input type="hidden" name="ticketId" value={t.id} />
              <label for={`r-${t.id}`}>Why nobody can reach him (request {t.id.slice(0, 8)})</label>
              <textarea id={`r-${t.id}`} name="reason" minlength="10" maxlength="300" required></textarea>
              <button aria-label={`Close request ${t.id.slice(0, 8)} as not reachable`}>Close as not reachable</button>
            </form>
          {/if}
        </li>
      {/each}
    </ul>
    {#if data.pages > 1}
      <nav class="paging" aria-label="Pages">
        {#if data.page > 1}<a href={`/admin/tickets?page=${data.page - 1}`}>Newer</a>{/if}
        {#if data.page < data.pages}<a href={`/admin/tickets?page=${data.page + 1}`}>Older</a>{/if}
      </nav>
    {/if}
  {/if}
</main>

<style>
  main { padding: 0 16px 32px; max-width: 720px; margin: 0 auto; }
  .paging { display: flex; gap: 16px; }
  .paging a { display: inline-flex; align-items: center; min-height: 48px; min-width: 48px; }
  .list { list-style: none; padding: 0; }
  .list li { margin: 16px 0; }
  textarea { display: block; width: 100%; min-height: 64px; margin: 8px 0; }
  .confirm { margin: 16px 0; }
  .confirm a.keep { display: inline-block; min-height: 48px; min-width: 48px; line-height: 48px; margin-left: 16px; }
  button { min-height: 48px; }
</style>
