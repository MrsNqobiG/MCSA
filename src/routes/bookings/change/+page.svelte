<!-- HP-28 Reschedule or cancel (first drafted by Gemini, batch 02; F21 real change of time, 22 Dec 2026). The booking moves in
     one step on the server, so he never loses the old time without getting the new one, and the professional is told. -->
<script lang="ts">
  import confirmed from '../../../../config/booking-confirmed.v0.json';
  import Slow from '$lib/look/Slow.svelte';
  import { tick } from 'svelte';
  import OneBooking from '$lib/components/OneBooking.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import copy from '../../../../config/booking-change.v0.json';
  import { canCancel, cancelMyBooking, changeBooking, isPast, openTimes, whyBooking, type Booking } from '$lib/bookings-flow.js';

  let one = $state<ReturnType<typeof OneBooking>>();
  let booking = $state<Booking | null>(null), now = $state(0);
  let said = $state(''), busy = $state(false), asking = $state(false);
  let times = $state<Awaited<ReturnType<typeof openTimes>> | null>(null), looking = $state(false), picked = $state('');

  async function say(words: string) { said = ''; await tick(); said = words; }
  async function look() {
    if (!booking || looking) return;
    looking = true; picked = ''; said = '';
    times = await openTimes(fetch, booking.expertHandle);
    looking = false;
    await tick(); document.getElementById('times-h')?.focus();
  }
  async function done(r: { ok: true } | { ok: false; reason: string }, yes: string) {
    const again = !r.ok && (r.reason === 'slot_taken' || r.reason === 'not_open' || r.reason === 'bad_slot');
    if (again && booking) { picked = ''; times = await openTimes(fetch, booking.expertHandle); } else { await one?.load(); if (r.ok) times = null; }
    busy = false;
    await tick(); document.getElementById(again ? 'times-h' : 'one-h')?.focus();
    await say(r.ok ? yes : whyBooking(r.reason === 'network' ? 'offline' : r.reason));
  }
  async function move(e: SubmitEvent) {
    e.preventDefault();
    if (!booking || busy) return;
    const [day, time, at] = picked.split('|');
    if (!time) { await say('Pick a time first.'); return; }
    busy = true;
    await done(await changeBooking(fetch, { move: booking.id, day, time, at }), 'Time changed. The professional still has to confirm the new time.');
  }
  async function cancel() {
    if (!booking || busy) return;
    busy = true;
    const r = await cancelMyBooking(fetch, booking.id);
    if (r.ok || r.reason !== 'network') { await done(r, copy.cancelledHeadline); return; }
    // G70/F122: no clear answer, so it may have been cancelled. Ask what the server says now, and never guess.
    const loaded = await one?.load();
    const now_ = booking as Booking | null; // load() has just written it
    if (loaded && now_?.status === 'cancelled') times = null;
    busy = false;
    await tick(); document.getElementById('one-h')?.focus();
    await say(!loaded ? whyBooking('offline') : now_?.status === 'cancelled' ? copy.cancelledHeadline : copy.cancelStill);
  }
</script>

<OneBooking bind:this={one} code="HP-28" title={copy.title} lead={copy.lead} {said} bind:booking bind:now>
  {#snippet children(b)}
    {#if canCancel(b) && !isPast(b, now)}
      {#if times === null}<button type="button" class="primary" disabled={busy || looking} onclick={look}>{looking ? 'Getting the open times…' : copy.changeTimeCta}</button>{#if looking}<p role="status"><Slow /></p>{/if}
      {:else}
        <h2 id="times-h" tabindex="-1">Pick a new time</h2>
        {#if times.state === 'ok' && times.days.length}
          <p>Asking for a new time gives up the old one straight away.{b.status === 'confirmed' ? ' The new time has to be confirmed too. Until then you two can write to each other only if you have another confirmed session.' : ''}</p>
          <form onsubmit={move}>
            {#each times.days as d (d.day)}
              <fieldset><legend>{d.label}</legend>
                {#each d.times as t (t.at)}<label class="time"><input type="radio" name="time" value="{d.day}|{t.time}|{t.at}" bind:group={picked} />{' '}{t.time}</label>{/each}
              </fieldset>
            {/each}
            <button type="submit" class="primary" disabled={busy}>{busy ? 'Working…' : 'Ask for this time'}</button>
          </form>
        {:else}
          <p>{times.state === 'ok' ? 'No open times in the next five days. Your booking stays as it is.' : times.state === 'gone' ? whyBooking('no_such_expert') : "Couldn't get the open times just now. Check your signal and try again."}</p>
          {#if times.state === 'error'}<button type="button" class="ghost" disabled={looking} onclick={look}>Try again</button>{/if}
        {/if}
      {/if}
      <button type="button" class="ghost" disabled={busy} onclick={() => (asking = true)}>{copy.cancelCta}</button>
    {:else}<p>{isPast(b, now) && canCancel(b) ? 'Its time has passed, so there is nothing to change.' : copy.notChangeable}</p><a class="primary" href="/?screen=experts">{confirmed.pickAnotherSlot}</a>{/if}
  {/snippet}
</OneBooking>

<ConfirmDialog bind:open={asking} title={copy.cancelTitle} description={copy.cancelDesc} confirm={copy.cancelConfirm} cancel={copy.cancelKeep} onconfirm={cancel} />

<style>
  h2, p { margin: 0; }
  h2:focus { outline: none; }
  form { display: flex; flex-direction: column; gap: 14px; }
  fieldset { margin: 0; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  legend { padding: 0 0 6px; font-weight: 700; }
  .time { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; margin: 0; padding: 0 14px; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .time input { width: 20px; height: 20px; min-height: 0; margin: 0; accent-color: var(--t-accent); }
</style>
