<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import ExpertLiveBanner from '$lib/ExpertLiveBanner.svelte'; // L313
  // E4 Expert dashboard — M1 slice: Tier-1 claim view. Expert surfaces stay plain
  // (no kasi voice). Enhance-progressively: forms work without JS.
  import { onMount } from 'svelte';
  let { data, form } = $props();
  // L127 (E-133): on a slow line the Claim button says what it is doing and cannot be sent twice. Without JS the
  // form still posts; the server treats his own repeat claim as his (claimResult), so this is comfort, not the guard.
  // It can never stay stuck on a live ticket: it comes back after CLAIM_WAIT_MS (an aborted or lost POST), and when
  // the page is restored from the back/forward cache. A re-tap is safe: the server answers "yours".
  const CLAIM_WAIT_MS = 15_000;
  function ready(b: HTMLButtonElement) {
    b.disabled = false;
    b.textContent = 'Claim';
    b.removeAttribute('aria-busy');
    if (b.dataset.label) b.setAttribute('aria-label', b.dataset.label);
  }
  function claiming(e: SubmitEvent) {
    const b = (e.currentTarget as HTMLFormElement).querySelector('button');
    if (!b) return;
    if (b.disabled) { e.preventDefault(); return; }
    b.dataset.label = b.getAttribute('aria-label') ?? '';
    b.disabled = true;
    b.textContent = 'Claiming…';
    b.setAttribute('aria-label', 'Claiming…');
    b.setAttribute('aria-busy', 'true');
    setTimeout(() => ready(b), CLAIM_WAIT_MS);
  }
  onMount(() => {
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) document.querySelectorAll<HTMLButtonElement>('form[action="?/claim"] button').forEach(ready);
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  });
</script>

<svelte:head><title>Expert dashboard</title></svelte:head>

<HelpLink />

<main class="dash native">
  <h1>On-call queue</h1>
  <p class="demo">Demo data — prototype build. Roster is demo-configured.</p>

  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  {#if form?.booked}<p class="ok" role="status">Session {form.booked}.</p>{/if}
  {#if form?.closed}<p class="ok" role="status">Closed. It is no longer in your list or the queue.</p>{/if}
  {#if form?.progress}<p class="ok" role="status">{form.progress === 'contact' ? 'Recorded: first contact made. The claim stays yours.' : 'Recorded: still with him. The claim stays yours.'}</p>{/if}

  <!-- ST5: his claimed tickets are leases — a progress event keeps each one his; silence returns it to the queue -->
  {#if data.mine.length}
    <h2 class="section">Your claimed tickets</h2>
    <ul class="tickets">
      {#each data.mine as m (m.id)}
        <li class="ticket mine" class:tier1={m.severity_tier === 1}>
          <h3>{m.severity_tier ? `Tier ${m.severity_tier}` : 'Unassessed (urgent)'} ticket from {new Date(m.created_at).toLocaleTimeString()}</h3>
          {#if m.lease_until}<p class="meta">Renew by {new Date(m.lease_until).toLocaleTimeString()} — otherwise it returns to the queue so he isn't left waiting.</p>{/if}
          <form method="POST" action="?/progress" class="row">
            <input type="hidden" name="ticketId" value={m.id} />
            <button name="kind" value="contact" aria-label="First contact made, ticket from {new Date(m.created_at).toLocaleTimeString()}">First contact made</button>
            <button name="kind" value="still_with_him" class="ghost" aria-label="Still with him, ticket from {new Date(m.created_at).toLocaleTimeString()}">Still with him</button>
          </form>
          <!-- L306: reading his words is for the expert who holds the ticket (the view action refuses anyone else), so the
               View form is here, on HIS claimed tickets. It used to sit on unclaimed tickets, where it could only be refused. -->
          <form method="POST" action="?/view" class="viewform">
            <input type="hidden" name="ticketId" value={m.id} />
            <label for="why-{m.id}">Why do you need to read the ticket from {new Date(m.created_at).toLocaleTimeString()}? (logged)</label>
            <div class="viewrow">
              <input id="why-{m.id}" name="why" required maxlength="200" />
              <button class="ghost">Read his words</button>
            </div>
          </form>
          <!-- L391/L394: close, after first contact on this claim; two steps, because it cannot be undone. Outcome words CLINICIAN-UNSIGNED. -->
          {#if form?.confirmClose?.ticketId === m.id}
            <form method="POST" action="?/close" class="row confirm" aria-label="Confirm closing">
              <p role="status">Close this ticket as "{data.closeChoices.find((o) => o.value === form?.confirmClose?.outcome)?.label}"? It leaves your list and the queue and cannot be undone.</p>
              <input type="hidden" name="ticketId" value={m.id} />
              <input type="hidden" name="outcome" value={form.confirmClose.outcome} />
              <button name="confirm" value="yes">Yes, close it</button>
              <a class="ghost" href="/expert">Keep it open</a>
            </form>
          {:else if !m.contacted}
            <p class="meta">Close appears once you record first contact on this claim.</p><!-- gate 8 #37 ⟦COPY-UNREVIEWED⟧ -->
          {:else}
            <form method="POST" action="?/close" class="row">
              <input type="hidden" name="ticketId" value={m.id} />
              {#each data.closeChoices as o (o.value)}
                <button name="outcome" value={o.value} class="ghost" aria-label="Close: {o.label}, ticket from {new Date(m.created_at).toLocaleTimeString()}">Close: {o.label}</button>
              {/each}
            </form>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if data.returned.length}
    <p class="ok" role="status">{data.returnedLine} ({data.returned.length === 1 ? 'one ticket' : `${data.returned.length} tickets`} today, most recently at {new Date(data.returned[0].at).toLocaleTimeString()}.)</p>
  {/if}

  <!-- M3.7: the on-call switch (the design's E4 toggle, as a plain form). Never removed from the roster by anything but this. -->
  <form method="POST" action="?/oncall" class="oncall">
    <input type="hidden" name="active" value={data.onCall?.active ? 'false' : 'true'} />
    <span>{data.onCall ? (data.onCall.active ? 'On call' : 'Off') : 'Not on the roster yet'}{data.onCall?.isBackup ? ' (backup)' : ''}</span>
    <button class="ghost">{data.onCall?.active ? 'Go off call' : 'Go on call'}</button>
  </form>
  {#if form?.claimed === false}<p class="err">{form.gone ? 'That ticket is not waiting for a claim any more: it was closed, or it is back in the queue below.' : 'Another expert claimed this ticket first.'}</p>{/if}
  {#if form?.claimed === true}<p class="ok" role="status">{form.already ? 'You already claimed this ticket. It is yours: record first contact to keep it.' : 'Claimed. The ticket is yours: record first contact to keep it.'}</p>{/if}
  {#if form?.content}
    <div class="content">
      <h2>Ticket content</h2>
      <p>{form.content}</p>
    </div>
  {/if}

  <p class="status-line" role="status" aria-live="assertive" aria-atomic="true">
    {#if data.queueFailed}
      <!-- gate-7 #55: never "No open tickets" when the list did not load; his own claimed tickets are above -->
      The waiting list could not load just now.{data.mine.length ? ' Your claimed tickets are above.' : ''} Check for new tickets again in a moment.
    {:else}
      {data.queue.total === 0 ? 'No open tickets.' : `${data.queue.total} open ticket${data.queue.total === 1 ? '' : 's'}, ${data.queue.tier1} Tier 1.`}
    {/if}
  </p>
  {#if !data.swept && !data.queueFailed}<p class="stale">Timed-out alerts could not be checked just now, so this list may be a little behind.</p>{/if}
  {#if data.queue.page > 1 && data.queue.tier1 > 0}
    <!-- review, 10 Nov: on a later page the newest Tier 1 tickets are not on screen; never let that be missed. L402: with
         more than a page of Tier 1 tickets some are on later pages too, so it says "the newest" (true in every case) -->
    <p class="tier1-elsewhere"><a href="/expert" data-sveltekit-reload>The newest Tier 1 tickets are on page 1: go to page 1</a></p>
  {/if}
  <!-- L147: a real reload. Handled inside the page, the same address never fetched the list again, so this did nothing. -->
  <form method="GET" class="refresh" data-sveltekit-reload><button class="ghost">Check for new tickets</button></form>
  <ExpertLiveBanner mark={data.mark} />

  {#if data.tickets.length === 0 && !data.queueFailed}
    <p class="empty">No open tickets.</p>
  {/if}

  <!-- M3.6: session requests from members (handle, slot, mode — nothing else is stored) -->
  <h2 class="section">Session requests</h2>
  {#if data.bookings.length === 0}<p class="empty">No session requests.</p>{/if}
  <ul class="tickets">
  {#each data.bookings as b (b.id)}
    <li class="booking">
      <h3>{b.memberHandle} · {b.day} {b.time} · {b.mode} · {b.status}</h3>
      {#if b.status === 'requested'}
        <form method="POST" action="?/book" class="row">
          <input type="hidden" name="id" value={b.id} />
          <button name="decision" value="confirmed">Confirm {b.memberHandle}</button>
          <button name="decision" value="declined" class="ghost">Decline {b.memberHandle}</button>
        </form>
      {/if}
    </li>
  {/each}
  </ul>

  <h2 class="section">Tickets</h2>
  <ul class="tickets">
  {#each data.tickets as t (t.id)}
    <li class="ticket" class:tier1={t.severity_tier === 1} data-tier={t.severity_tier ?? ''}>
      <h2>{t.severity_tier ? `Tier ${t.severity_tier}` : 'Unassessed (urgent)'} ticket from {new Date(t.created_at).toLocaleTimeString()}</h2>
      <div class="row">
        <span class="src">{t.source}</span>
        <span class="status">{t.status}</span>
      </div>
      <div class="row meta">
        <span>{new Date(t.created_at).toLocaleTimeString()}</span>
        {#if t.timeout_at}<span>fallback at {new Date(t.timeout_at).toLocaleTimeString()}</span>{/if}
      </div>
      <div class="row">
        <form method="POST" action="?/claim" onsubmit={claiming}>
          <input type="hidden" name="ticketId" value={t.id} />
          <button aria-label="Claim ticket from {new Date(t.created_at).toLocaleTimeString()}">Claim</button>
        </form>
      </div>
    </li>
  {/each}
  </ul>
  <!-- L301: every open ticket is reachable. Plain links with a real reload, so they work with no JavaScript. -->
  {#if data.queue.pages > 1}
    <nav class="paging" aria-label="More tickets">
      <p class="showing">Page {data.queue.page} of {data.queue.pages}: tickets {data.queue.from} to {data.queue.to} of {data.queue.total}, Tier 1 first, newest alert first, then the rest by tier, longest waiting first. The queue moves as tickets are claimed: check page 1 again.</p>
      {#if data.queue.page > 1}<a class="prev-page" href="?page={data.queue.page - 1}" data-sveltekit-reload>Previous {data.queue.size}</a>{/if}
      {#if data.queue.page < data.queue.pages}<a class="next-page" href="?page={data.queue.page + 1}" data-sveltekit-reload>Next {data.queue.nextCount}</a>{/if}
    </nav>
  {/if}
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; }
  .dash { display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; }
  .empty { color: var(--muted); }
  .paging { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
  .paging p { flex-basis: 100%; margin: 0; color: var(--muted); }
  .stale { margin: 0 0 12px; }
  .paging a, .tier1-elsewhere a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; }
  .tickets { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .ticket h2 { font-size: 16px; margin: 0; }
  h2.section { font-size: 18px; margin: 8px 0 0; }
  .booking { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .booking h3 { font-size: 15px; margin: 0; overflow-wrap: anywhere; }
  .ticket.mine h3 { font-size: 15px; margin: 0; }
  .oncall { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .ok { color: var(--muted); margin: 0; }
  .status-line { margin: 0; font-weight: 700; }
  .refresh button { min-height: 48px; }
  .ticket { background: var(--white); border: 1px solid var(--wash); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .ticket.tier1 { border: 2px solid var(--ink); }
  .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .tier { font-weight: 750; }
  .src, .status { color: var(--muted); font-size: 13.5px; }
  .meta { color: var(--line); font-size: 12.5px; }
  button { min-height: 48px; padding: 0 18px; border-radius: 12px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 14px; }
  button.ghost { background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); }
  /* L402 gate 7: the safe way out of the close confirmation is a full-size control, not a small text link */
  a.ghost { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; min-width: 48px; padding: 0 18px; border-radius: 12px; background: var(--white); color: var(--ink); border: 1.5px solid var(--ink); font-weight: 700; font-size: 14px; text-decoration: none; }
  /* the labelled why-form takes its own full line; min-width:0 lets the text input shrink below its
     browser default (~20 chars), which is what overflowed a 320 px screen (a11y sweep, 23 Sep) */
  .viewform { display: flex; flex-direction: column; gap: 6px; flex: 1 1 100%; min-width: 0; }
  .viewform label { font-size: 14px; color: var(--muted); }
  .viewrow { display: flex; gap: 8px; min-width: 0; }
  .viewrow input { width: 0; }
  .viewform input[name='why'] { flex: 1; min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 14px; min-width: 0; }
  .content { background: var(--white); border: 1.5px solid var(--ink); border-radius: 14px; padding: 12px 14px; }
  .content h2 { font-size: 15px; margin: 0 0 6px; }
  .content p { margin: 0; }
</style>
