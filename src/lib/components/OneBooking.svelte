<!-- F21: the frame HP-26 to HP-31 share. Loads his bookings, finds the one in ?id=, shows it, and leaves the rest to the page.
     The said line is always there, outside the loaded part, so a message survives a reload.
     G119 (docs/design/fire-2026-12-25): a booking is one thing he holds, so it keeps its card (operator, 26 Dec). -->
<script lang="ts">
  import confirmed from '../../../config/booking-confirmed.v0.json';
  import { onMount, tick, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { bookingLine, loadMyBookings, when, type Booking } from '$lib/bookings-flow.js';

  let { code, title, lead = '', said = $bindable(''), booking = $bindable(null), now = $bindable(0), children }: {
    code: string; title: string; lead?: string; said?: string; booking?: Booking | null; now?: number; children: Snippet<[Booking]>;
  } = $props();
  let state = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  /** true: it really loaded */
  export async function load(): Promise<boolean> {
    const id = page.url.searchParams.get('id') ?? '';
    if (state !== 'ok') state = 'loading';
    const r = await loadMyBookings(fetch);
    now = Date.now();
    if (r.state === 'ok') booking = r.bookings.find((b) => b.id === id) ?? null;
    if (r.state !== 'error' || state !== 'ok') state = r.state;
    return r.state === 'ok';
  }
  /** emptied first, so the same words are read out again */
  export async function say(words: string) { said = ''; await tick(); said = words; }
  export const top = () => document.getElementById('one-h')?.focus();
  onMount(() => { void load(); });
</script>

<svelte:head><title>{title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code={code} data-state={state} data-booking-status={booking?.status ?? 'none'}>
    <h1 id="one-h" tabindex="-1">{title}</h1>
    {#if lead}<p class="lede">{lead}</p>{/if}
    <p role="status" class="said">{said}</p>
    {#if state === 'ok' && booking}
      <section class="panel" aria-label="Your booking">
        <p class="who">{booking.expertHandle}</p>
        <p class="small">{booking.mode} · {when(booking)}</p>
        <p>{bookingLine(booking, now)}</p>
      </section>
      {@render children(booking)}
    {:else}<PageState state={state === 'ok' ? 'not_found' : state} what="your booking" gone={confirmed.missing} retry={load} />{/if}
    <a class="ghost" href="/bookings">{confirmed.myBookingsLabel}</a>
  </main>
</LookPage>

<style>
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p, h2 { margin: 0; }
  .who { font: 500 calc(27px * var(--lk-a)) / 1.08 var(--lk-display); overflow-wrap: anywhere; }
  h1:focus { outline: none; }
  .said { margin: 0; font-weight: 700; }
  .said:empty { position: absolute; }
</style>
