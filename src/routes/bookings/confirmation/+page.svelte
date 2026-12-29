<!-- HP-26 Booking confirmation (first drafted by Gemini, batch 02; wired 19 Dec 2026; F21, 22 Dec). The status is the server's:
     never "confirmed" before the professional has. The calendar file is built on the phone, with no name and no health words. -->
<script lang="ts">
  import copy from '../../../../config/booking-confirmed.v0.json';
  import mine from '../../../../config/my-bookings.v0.json';
  import OneBooking from '$lib/components/OneBooking.svelte';
  import { buildCalendarIcs, canCancel, canRate, changeBooking, isPast, whyBooking, type Booking } from '$lib/bookings-flow.js';

  let one = $state<ReturnType<typeof OneBooking>>();
  let said = $state(''), now = $state(0);
  let busy = $state(false);
  /** L841: his yes to the time the professional put forward, for the time on his screen */
  async function yes(b: Booking) {
    if (busy || !b.startsAt) return;
    busy = true;
    const r = await changeBooking(fetch, { accept: b.id, at: b.startsAt });
    await one?.load(); busy = false; one?.top();
    await one?.say(r.ok ? copy.offerTaken : whyBooking(r.reason));
  }
  function download(b: Booking) {
    const ics = buildCalendarIcs({ uid: b.id, start: b.startsAt });
    if (!ics) { void one?.say(copy.noTime); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'mcsa-appointment.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    void one?.say(copy.calendarDone);
  }
</script>

<OneBooking bind:this={one} code="HP-26" title={copy.title} bind:said bind:now>
  {#snippet children(b)}
    {@const id = encodeURIComponent(b.id)}
    {#if b.askFirst}<a class="primary" href="/bookings/questions?id={id}">Two quick questions</a>{/if}
    {#if b.offered && !isPast(b, now)}
      <button type="button" class="primary" disabled={busy} onclick={() => yes(b)}>{busy ? 'Working…' : copy.yesToOffer}</button>
      <a class="ghost" href="/bookings/change?id={id}">{copy.otherThanOffer}</a>
    {:else if canCancel(b) && !isPast(b, now)}
      <a class="ghost" href="/bookings/reminders?id={id}">{b.remindDay || b.remindHour ? 'Change my reminders' : 'Add reminders'}</a>
      <button type="button" class="ghost" onclick={() => download(b)}>{copy.addCalendarLabel}</button>
      <p class="small">{copy.calendarPrivacyNote}</p>
      <a class="ghost" href="/bookings/details?id={id}">Share your name and area</a>
      <a class="ghost" href="/bookings/change?id={id}">{mine.changeCta}</a>
    {:else if canRate(b, now)}<a class="ghost" href="/bookings/after?id={id}">{b.rating ? 'Change my answer' : 'How was it?'}</a>
    {:else}<a class="primary" href="/?screen=experts">{copy.pickAnotherSlot}</a>{/if}
    <a class="ghost" href="/ask-expert/report?who={encodeURIComponent(b.expertHandle)}">Report {b.expertHandle}</a>
  {/snippet}
</OneBooking>
