<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  type B = (typeof data.requests)[number];
  const at = (b: B) => (b.startsAt ? WHEN.format(new Date(b.startsAt)) : `${b.day} ${b.time}`);
  // a past time does not prove the session happened, so it never says so
  const was = (b: B) => (b.notMet ? 'You did not meet.' : b.status === 'confirmed' ? 'It was confirmed.' : b.status === 'requested' ? (b.offered ? 'He did not answer your offer in time.' : 'It was not answered in time.') : b.status === 'cancelled' ? 'He cancelled it.' : 'You could not make it.');
</script>

<!-- N46 Bookings list, PR-22, PR-23 in part (F163; L841 offers another time). ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Your sessions</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N46">
  <h1>Your sessions</h1>
  {#if form?.message}<p class="box" role={form.ok ? 'status' : 'alert'}>{form.message}</p>{/if}
  <p>Names men chose for themselves, and times. Sessions are free to the man. What he wants to talk about is not kept here.</p>
  <nav class="row" aria-label="Show">
    <a class="back" href="/expert/bookings" aria-current={data.mode ? undefined : 'page'}>All</a>
    {#each data.modes as m (m)}<a class="back" href="/expert/bookings?mode={m}" aria-current={data.mode === m ? 'page' : undefined}>{m}</a>{/each}
  </nav>
  {#if data.down}
    <p class="box" role="alert">Your sessions could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.now.length}
      <h2>Now</h2>
      <ul>{#each data.now as n (n.id)}<li><h3>{n.handle}</h3><p>{WHEN.format(n.at)} · {n.mode}</p><a class="back" href="/expert/session/{n.id}">{n.startedAt ? 'Started. Open it' : 'Before you start'}: {n.handle}</a></li>{/each}</ul>
    {/if}

    <h2>Requests</h2>
    {#if data.requests.length}
      <ul>{#each data.requests as b (b.id)}
        <li data-booking={b.id}>
          <h3>{b.memberHandle}</h3><p>{at(b)} · {b.mode}</p>
          {#if b.offered}
            <p>You offered him this time. It is kept free, and it is not booked until he says yes.</p>
            <form method="POST">
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="at" value={b.startsAt ?? ''} />
              <button name="what" value="declined" class="ghost" aria-label="Take the offer back: {b.memberHandle}, {at(b)}">Take the offer back</button>
            </form>
          {:else}
          <form method="POST" class="row">
            <input type="hidden" name="id" value={b.id} /><input type="hidden" name="at" value={b.startsAt ?? ''} />
            <button name="what" value="confirmed" aria-label="Confirm {b.memberHandle}, {at(b)}">Confirm</button>
            <button name="what" value="declined" class="ghost" aria-label="I can't make it: {b.memberHandle}, {at(b)}">I can't make it</button>
          </form>
          {#if data.days.length}
            <details>
              <summary>Offer another time</summary>
              <form method="POST">
                <input type="hidden" name="id" value={b.id} /><input type="hidden" name="at" value={b.startsAt ?? ''} />
                <p>He is told that you can't make the time he asked for, and the time you can do. He can say yes, pick another time, or cancel.</p>
                <label for="offer-{b.id}">Your open times</label>
                <select id="offer-{b.id}" name="offer" required><option value="">Pick a time</option>{#each data.days as d (d.label)}<optgroup label={d.label}>{#each d.times as t (t.at)}<option value={t.at}>{d.label}, {t.time}</option>{/each}</optgroup>{/each}</select>
                <button name="what" value="offer" aria-label="Offer this time to {b.memberHandle}">Offer this time</button>
              </form>
            </details>
          {/if}
          {/if}
        </li>
      {/each}</ul>
    {:else}<p>No man is waiting for an answer{data.mode ? ` for ${data.mode}` : ''}.</p>{/if}

    <h2>Coming up</h2>
    {#if data.upcoming.length}
      <ul>{#each data.upcoming as b (b.id)}
        <li data-booking={b.id}>
          <h3>{b.memberHandle}</h3><p>{at(b)} · {b.mode}</p>
          {#if b.shared}<a class="back" href="/expert/bookings/{b.id}">{b.memberHandle} shared something with you: open it</a>
          {:else if b.asked}<p data-asked>You asked for his name and area on {WHEN.format(new Date(b.asked))}. He isn't sharing it now. He doesn't have to, and you can't ask again for this session.</p>
          {:else if b.canAsk}
            <details>
              <summary>Ask for his name and area</summary>
              <form method="POST">
                <input type="hidden" name="id" value={b.id} />
                <p>He can say yes, share less, or say no without a reason. You can ask once for a session.</p>
                <fieldset><legend>Why you ask. He reads this.</legend>{#each Object.entries(data.why) as [v, words] (v)}<label class="pick"><input type="radio" name="why" value={v} required /> <span>{words}</span></label>{/each}</fieldset>
                <button name="what" value="ask" aria-label="Ask him: {b.memberHandle}">Ask him</button>
              </form>
            </details>
          {/if}
          {#if b.startsAt}
            <a class="back" href="/expert/bookings/{b.id}/calendar" aria-label="Add to my calendar: {b.memberHandle}, {at(b)}">Add to my calendar</a>
            <details>
              <summary>Can't make it any more?</summary>
              <form method="POST">
                <input type="hidden" name="id" value={b.id} /><input type="hidden" name="at" value={b.startsAt} />
                <p>He is told that you can't make it after all, that it is not about him, and that he can pick another time. You can't undo this.</p>
                <button name="what" value="off" aria-label="Call it off: {b.memberHandle}, {at(b)}">Call it off</button>
              </form>
            </details>
          {/if}
        </li>
      {/each}</ul>
    {:else}<p>Nothing coming up{data.mode ? ` for ${data.mode}` : ''}.</p>{/if}

    <h2>Past</h2>
    {#if data.past.length}
      <ul>{#each data.past as b (b.id)}<li data-booking={b.id}><h3>{b.memberHandle}</h3><p>{at(b)} · {b.mode}. {was(b)}</p>
        {#if b.canSay}<form method="POST"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="at" value={b.startsAt ?? ''} />
          <button name="what" value={b.notMet ? 'met' : 'not_met'} class="ghost" aria-label="{b.notMet ? 'We did meet' : 'We did not meet'}: {b.memberHandle}, {at(b)}">{b.notMet ? 'We did meet' : 'We did not meet'}</button></form>{/if}</li>{/each}</ul>
      <p>If you did not meet, he is told kindly, once. Nobody counts it, and he can book again.</p>
      {#if data.past.length === 50}<p>The latest 50 are shown.</p>{/if}
    {:else}<p>Nothing yet{data.mode ? ` for ${data.mode}` : ''}.</p>{/if}
  {/if}
  <a class="back" href="/expert/hours">Your hours: when men can ask for a session</a>
  <a class="back" href="/expert/referrals">Pass a man on to a colleague</a>
  <a class="back" href="/expert/notes">Session notes</a>
  <a class="back" href="/expert/tasks">Tasks you set</a>
  <a class="back" href="/expert/journal">Journal entries men send you</a>
  <a class="back" href="/expert/tool-use">Tools men used</a>
  <a class="back" href="/expert/pay">My pay</a>
  <a class="back" href="/expert/handover">Can't make several? Tell the men together</a>
  <a class="back" href="/expert">Back to the on-call desk</a>
</main>

<style>
  nav a { padding: 0 12px; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  .pick { display: flex; flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .pick input { flex: none; width: 24px; height: 24px; min-height: 0; margin: 0; }
  nav a[aria-current] { text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 3px; }
  nav a:not([aria-current]) { text-decoration: none; }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; }
  details form { display: flex; flex-direction: column; gap: 10px; }
</style>
