<!-- HP-26 Booking confirmation (first drafted by Gemini, batch 02; reviewed and wired 19 Dec 2026). Shows one of HIS
     bookings, read from the existing GET /api/bookings, with the status the server holds: it never says "confirmed"
     before the professional has. A neutral calendar file (no name, no health words) is built on the phone. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BOOKINGS_FLOW, loadMyBookings, statusLabel, canCancel, buildCalendarIcs } from '$lib/bookings-flow.js';

  type Loaded = Awaited<ReturnType<typeof loadMyBookings>>;
  const copy = BOOKINGS_FLOW.hp26;
  const n29 = BOOKINGS_FLOW.n29;
  let result = $state<Loaded | null>(null);
  let note = $state('');
  const id = $derived(page.url.searchParams.get('id') ?? '');
  const booking = $derived(result?.state === 'ok' ? (result.bookings.find((b) => b.id === id) ?? null) : null);

  async function load() {
    result = null;
    result = await loadMyBookings(fetch);
  }
  onMount(load);

  function download() {
    if (!booking) return;
    const ics = buildCalendarIcs({ uid: booking.id, start: booking.startsAt });
    if (!ics) { note = copy.noTime; return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'mcsa-appointment.ics';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    note = copy.calendarDone;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-26" data-booking-status={booking?.status ?? 'none'}>
    <h1>{copy.title}</h1>

    <div role="status" aria-live="polite">
      {#if result === null}
        <p>{n29.loading}</p>
      {:else if result.state === 'signed_out'}
        <p class="empty">{n29.signedOut}</p>
      {:else if result.state === 'error'}
        <p class="err">{n29.error}</p>
      {:else if !booking}
        <p class="empty">{copy.missing}</p>
      {/if}
    </div>
    {#if result?.state === 'error'}<button type="button" class="ghost" onclick={load}>{n29.retry}</button>{/if}

    {#if booking}
      <section class="panel">
        <p class="who">{booking.expertHandle}</p>
        <p class="small">{booking.mode} · {booking.day} {booking.time}</p>
        <p>{statusLabel(booking.status)}</p>
      </section>
      {#if canCancel(booking)}
        <button type="button" class="ghost" onclick={download}>{copy.addCalendarLabel}</button>
        <p class="small">{copy.calendarPrivacyNote}</p>
        <a class="ghost" href="/bookings/change?id={encodeURIComponent(booking.id)}">{n29.changeCta}</a>
      {:else if booking.status === 'declined'}
        <a class="primary" href="/?screen=experts">{copy.pickAnotherSlot}</a>
      {/if}
      <p class="small" role="status" aria-live="polite">{note}</p>
    {/if}

    <a class="ghost" href="/bookings">{copy.myBookingsLabel}</a>
  </main>
</LookPage>

<style>
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
  .who { font-weight: 700; }
</style>
