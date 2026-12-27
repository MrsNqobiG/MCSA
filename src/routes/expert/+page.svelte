<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import AppLink from '$lib/AppLink.svelte';
  import ExpertLiveBanner from '$lib/ExpertLiveBanner.svelte'; // L313
  // E4 Expert dashboard — M1 slice: Tier-1 claim view. Expert surfaces stay plain
  // (no kasi voice). Enhance-progressively: forms work without JS.
  import { onMount } from 'svelte';
  import { ago } from '$lib/ago.js';
  let { data, form } = $props();
  // L127, F76: static/staff-claim.js, in the head below, shows "Claiming…" and stops a second send, before this code
  // arrives too. As it takes over, this code writes the button's own label again: here a waiting button gets its words back.
  onMount(() => {
    for (const b of document.querySelectorAll('form[action="?/claim"] button[aria-busy]')) b.setAttribute('aria-label', 'Claiming…');
  });
</script>

<svelte:head><title>Expert dashboard</title><script src="/staff-claim.js"></script></svelte:head>

<HelpLink />

<main class="dash native">
  <h1>On-call queue</h1>
  <p class="demo">Demo data — prototype build. Roster is demo-configured.</p>

  {#if form?.message}<p class="err">{form.message}</p>{/if}
  {#if form?.booked}<p class="ok" role="status">Session {form.booked}.</p>{/if}
  {#if form?.progress}<p class="ok" role="status">{form.progress === 'contact' ? 'Recorded: first contact made. The claim stays yours.' : 'Recorded: still with him. The claim stays yours.'}</p>{/if}

  {#if form?.declined}<p class="ok" role="status">You said no. He stays with the professional who has him.</p>{/if}
  {#if data.closed && !form}<p class="ok" role="status">The request is closed.</p>{/if}
  {#if data.back && !form}<p class="ok" role="status">You gave the request back. It waits for the others again.</p>{/if}

  <!-- PR-18: another professional asks him to take over -->
  {#if data.handovers.offers.length}
    <h2 class="section">You are asked to take over</h2>
    <ul class="tickets" data-handovers>
      {#each data.handovers.offers as o (o.id)}
        <li class="ticket" class:tier1={o.tier === 1}>
          <h3>{o.tier ? `Tier ${o.tier}` : 'Unassessed'} ticket from {new Date(o.since).toLocaleTimeString()}</h3>
          <p class="meta">Until you say yes, he stays with the professional who asked you.</p>
          <form method="POST" action="?/handover" class="row">
            <input type="hidden" name="id" value={o.id} />
            <button name="answer" value="yes" aria-label="Yes, take over the ticket from {new Date(o.since).toLocaleTimeString()}">Yes, take over</button>
            <button name="answer" value="no" class="ghost" aria-label="No, I can't take the ticket from {new Date(o.since).toLocaleTimeString()}">No, I can't</button>
          </form>
        </li>
      {/each}
    </ul>
  {/if}
  {#if data.handovers.taken.length}<p class="ok" role="status">Another professional took over {data.handovers.taken.length === 1 ? 'one request' : `${data.handovers.taken.length} requests`} from you today, most recently at {new Date(data.handovers.taken[0]).toLocaleTimeString()}.</p>{/if}

  <!-- ST5: his claimed tickets are leases — a progress event keeps each one his; silence returns it to the queue -->
  {#if data.mine.length}
    <h2 class="section">Your claimed tickets</h2>
    <ul class="tickets">
      {#each data.mine as m (m.id)}
        <li class="ticket mine" class:tier1={m.severity_tier === 1}>
          <h3>{m.severity_tier ? `Tier ${m.severity_tier}` : 'Unassessed'} ticket from {new Date(m.created_at).toLocaleTimeString()}</h3>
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
          <p class="alerts-link"><a href="/expert/ticket/{m.id}" data-sveltekit-reload>Open this request: renew, hand over, close</a></p>
          {#if m.care}<p class="alerts-link"><a href="/expert/care/{m.id}" data-sveltekit-reload>Messages, ticket from {new Date(m.created_at).toLocaleTimeString()}</a></p>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if data.returned.length}
    <p class="ok" role="status">{data.returnedLine} ({data.returned.length === 1 ? 'one ticket' : `${data.returned.length} tickets`} today, most recently at {new Date(data.returned[0].at).toLocaleTimeString()}.)</p>
  {/if}

  <!-- F301 ⟦COPY-UNREVIEWED⟧: closed by default, so the queue stays near; opens without JavaScript -->
  {#if !data.heldWaiting}
    <p class="err" role="status" data-held-waiting="failed">Held, and no answer yet: this list could not be read. Men may be waiting. Load the page again.</p>
  {:else}
    <details class="held" data-held-waiting={data.heldWaiting.length}>
      <summary>Held, and no answer yet: {data.heldWaiting.length}{#if data.heldWaiting.length}<span class="longest">, the longest from {ago(Date.parse(data.heldWaiting[0].since), data.now)}</span>{/if}</summary>
      <p class="meta">A professional holds these requests, and the man still waits for an answer. Longest wait first. This list takes nothing back and alerts nobody.</p>
      {#if data.heldWaiting.length}
        <ol>
          {#each data.heldWaiting as h, i (i)}
            <li><b>{h.tier ? `Tier ${h.tier}` : 'Unassessed'}</b>: {h.written ? 'he wrote' : 'taken'} {ago(Date.parse(h.since), data.now)}, no answer since.{#if h.stillAt}{' '}“Still with him” recorded {ago(Date.parse(h.stillAt), data.now)}.{/if}</li>
          {/each}
        </ol>
      {/if}
    </details>
  {/if}

  <p class="alerts-link"><a href="/expert/practice" data-sveltekit-reload>Practice shift: made-up requests</a></p>
  <!-- PR-17 -->
  <p class="alerts-link"><a href="/expert/follow-ups" data-sveltekit-reload>From last night: {data.lastNight ?? 'could not be counted, open the list'}</a></p>

  <!-- PR-11: worries about a man; shown to a professional on call -->
  <p class="alerts-link"><a href="/expert/worries" data-sveltekit-reload data-worries>Worried about a man: {data.worries ? `${data.worries.waiting} waiting, ${data.worries.mine} yours` : 'could not be counted, open the list'}</a></p>

  <!-- M3.7: the on-call switch (the design's E4 toggle, as a plain form). Never removed from the roster by anything but this. -->
  <form method="POST" action="?/oncall" class="oncall">
    <input type="hidden" name="active" value={data.onCall?.active ? 'false' : 'true'} />
    <span>{data.onCall ? (data.onCall.active ? 'On call' : 'Off') : 'Not on the roster yet'}{data.onCall?.isBackup ? ' (backup)' : ''}</span>
    <button class="ghost">{data.onCall?.active ? 'Go off call' : 'Go on call'}</button>
  </form>
  <p class="alerts-link">{#if data.noAlerts}<b>No phone of yours will be alerted.</b> {/if}<a href="/expert/alerts" data-sveltekit-reload>Alerts on my phone</a></p>
  {#if form?.claimed === false}<p class="err">{form.gone ? 'That ticket is not waiting for a claim any more: it was closed, or it is back in the queue below.' : 'Another expert claimed this ticket first.'}</p>{/if}
  {#if form?.claimed === true}<p class="ok" role="status">{form.already ? 'You already claimed this ticket. It is yours: record first contact to keep it.' : 'Claimed. The ticket is yours: record first contact to keep it.'}</p>{/if}
  {#if form?.content}
    <div class="content">
      <h2>Ticket content</h2>
      <p>{form.content}</p>
    </div>
  {/if}

  <p class="status-line" role="status" aria-live="assertive" aria-atomic="true">
    {data.queue.total === 0 ? 'No open tickets.' : `${data.queue.total} open ticket${data.queue.total === 1 ? '' : 's'}, ${data.queue.tier1} Tier 1.`}
  </p>
  {#if data.queue.page > 1 && data.queue.tier1 > 0}
    <!-- review, 10 Nov: on a later page the Tier 1 tickets are not on screen; never let that be missed -->
    <p class="tier1-elsewhere"><a href="/expert" data-sveltekit-reload>Tier 1 tickets are on page 1: go to page 1</a></p>
  {/if}
  <!-- L147: a real reload. Handled inside the page, the same address never fetched the list again, so this did nothing. -->
  <form method="GET" class="refresh" data-sveltekit-reload><button class="ghost">Check for new tickets</button></form>
  <ExpertLiveBanner mark={data.mark} />

  {#if data.tickets.length === 0}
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
          <input type="hidden" name="startsAt" value={b.startsAt ? new Date(b.startsAt).toISOString() : ''} />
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
      <h2>{t.severity_tier ? `Tier ${t.severity_tier}` : 'Unassessed'} ticket from {new Date(t.created_at).toLocaleTimeString()}</h2>
      <div class="row">
        <span class="src">{t.source}</span>
        <span class="status">{t.status}</span>
      </div>
      {#if t.unassessed}<p>Nobody has assessed it yet, so it is treated as Tier 1.</p>{/if}
      {#if t.gone}<p>He deleted his account. No message can reach him here.</p>{/if}
      <div class="row meta">
        <span>{new Date(t.created_at).toLocaleTimeString()}</span>
        {#if t.timeout_at}<span>fallback at {new Date(t.timeout_at).toLocaleTimeString()}</span>{/if}
      </div>
      <div class="row">
        <form method="POST" action="?/claim">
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
      <p class="showing">Page {data.queue.page} of {data.queue.pages}: tickets {data.queue.from} to {data.queue.to} of {data.queue.total}, Tier 1 first, then the longest waiting. The queue moves as tickets are claimed: check page 1 again.</p>
      {#if data.queue.page > 1}<a class="prev-page" href="?page={data.queue.page - 1}" data-sveltekit-reload>Previous {data.queue.size}</a>{/if}
      {#if data.queue.page < data.queue.pages}<a class="next-page" href="?page={data.queue.page + 1}" data-sveltekit-reload>Next {data.queue.nextCount}</a>{/if}
    </nav>
  {/if}
  <AppLink />
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; }
  .dash { display: flex; flex-direction: column; gap: 12px; }
  h1 { font-size: 24px; margin: 0; }
  .demo { color: var(--line); font-size: 12px; border: 1px dashed var(--wash); border-radius: 10px; padding: 8px 10px; margin: 0; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; }
  .empty { color: var(--muted); }
  .held { border: 1px solid var(--wash); border-radius: 14px; padding: 0 14px; background: var(--white); overflow-wrap: anywhere; font-size: 1rem; }
  .held summary { min-height: 48px; padding: 12px 0; box-sizing: border-box; font-weight: 700; cursor: pointer; }
  .held ol { margin: 0 0 12px; padding-left: 1.6em; display: flex; flex-direction: column; gap: 8px; }
  .held .meta { color: var(--muted); font-size: .9rem; margin: 0 0 10px; }
  .paging { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
  .paging p { flex-basis: 100%; margin: 0; color: var(--muted); }
  .paging a, .tier1-elsewhere a, .alerts-link a { color: var(--ink); min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; }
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
