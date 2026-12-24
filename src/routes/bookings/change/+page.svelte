<!-- HP-28 Reschedule or cancel (first drafted by Gemini, batch 02; reviewed and wired 19 Dec 2026). Cancels one of HIS
     bookings through the existing POST /api/bookings { cancel } after a confirm step; says "cancelled" only when the
     server says so. A new time is a new booking (the API has no reschedule), and the page says that plainly. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ConfirmDialog } from '$lib/look/kit/index.js';
  import { BOOKINGS_FLOW, loadMyBookings, cancelMyBooking, statusLabel, canCancel } from '$lib/bookings-flow.js';

  type Loaded = Awaited<ReturnType<typeof loadMyBookings>>;
  const copy = BOOKINGS_FLOW.hp28;
  const n29 = BOOKINGS_FLOW.n29;
  let result = $state<Loaded | null>(null);
  let confirmOpen = $state(false);
  let busy = $state(false);
  let done = $state(false);
  let status = $state('');
  const id = $derived(page.url.searchParams.get('id') ?? '');
  const booking = $derived(result?.state === 'ok' ? (result.bookings.find((b) => b.id === id) ?? null) : null);

  async function load() {
    result = null;
    result = await loadMyBookings(fetch);
  }
  onMount(load);

  async function cancel() {
    if (!booking || busy) return;
    busy = true;
    status = copy.cancelling;
    const r = await cancelMyBooking(fetch, booking.id);
    if (r.ok) { done = true; status = copy.cancelledHeadline; busy = false; return; }
    // no clear answer: the server may have cancelled it. Ask what it says now, and never guess.
    const unsure = r.reason === 'network' || r.reason === 'failed';
    const again = await loadMyBookings(fetch);
    busy = false;
    if (again.state === 'ok') result = again;
    const now = again.state === 'ok' ? again.bookings.find((b) => b.id === id)?.status : undefined;
    if (now === 'cancelled') { done = true; status = copy.cancelledHeadline; }
    else status = !unsure ? copy.cancelFailed : now ? copy.cancelStill : copy.cancelUnknown;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-28">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if result === null}
      <p role="status">{n29.loading}</p>
    {:else if result.state === 'signed_out'}
      <p class="empty">{n29.signedOut}</p>
    {:else if result.state === 'error'}
      <p class="err" role="status">{n29.error}</p>
      <button type="button" class="ghost" onclick={load}>{n29.retry}</button>
    {:else if !booking}
      <p class="empty">{BOOKINGS_FLOW.hp26.missing}</p>
    {:else}
      <section class="panel">
        <p class="who">{booking.expertHandle}</p>
        <p class="small">{booking.mode} · {booking.day} {booking.time}</p>
        <p>{done ? BOOKINGS_FLOW.statusLabels.cancelled : statusLabel(booking.status)}</p>
      </section>
      {#if !done && canCancel(booking)}
        <button type="button" class="primary" disabled={busy} onclick={() => (confirmOpen = true)}>{copy.cancelCta}</button>
        <a class="ghost" href="/?screen=experts">{copy.changeTimeCta}</a>
        <p class="small">{copy.changeTimeNote}</p>
      {:else if !done}
        <p class="empty">{copy.notChangeable}</p>
      {/if}
    {/if}

    <p class="status" role="status" aria-live="polite">{status}</p>
    <a class="ghost" href="/bookings">{BOOKINGS_FLOW.hp26.myBookingsLabel}</a>
  </main>
</LookPage>

<ConfirmDialog bind:open={confirmOpen} title={copy.cancelTitle} description={copy.cancelDesc} confirm={copy.cancelConfirm} cancel={copy.cancelKeep} onconfirm={cancel} />

<style>
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
  .who { font-weight: 700; }
  .status { margin: 0; font-weight: 600; }
</style>
