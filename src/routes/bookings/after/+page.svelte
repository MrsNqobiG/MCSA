<!-- HP-29 After the session (F21, 22 Dec 2026). One tap, optional, never asked for by a notice. Staff see answers only in full
     groups of ten men; the professional never does. "Refer a brother" opens their card (N110, F386). -->
<script lang="ts">
  import { tick } from 'svelte';
  import OneBooking from '$lib/components/OneBooking.svelte';
  import { AFTER, canRate, changeBooking, whyBooking, type Booking } from '$lib/bookings-flow.js';

  const RATINGS = [['good', 'Good'], ['okay', 'Okay'], ['not_good', 'Not good']] as const;
  let one = $state<ReturnType<typeof OneBooking>>();
  let booking = $state<Booking | null>(null), now = $state(0), said = $state(''), busy = $state(false);
  async function save(rating: Booking['rating'], chips: string[]) {
    if (!booking || busy) return;
    busy = true; said = '';
    const r = await changeBooking(fetch, { rate: booking.id, rating, chips });
    if (r.ok) booking = { ...booking, rating, chips }; else if (r.reason === 'offline') await one?.load();
    busy = false; await tick();
    if (r.ok && !rating) document.getElementById('how-h')?.focus();
    said = r.ok ? (rating ? 'Saved. Thank you.' : 'Taken back.') : whyBooking(r.reason);
  }
</script>

<OneBooking bind:this={one} code="HP-29" title="How was it?" {said} bind:booking bind:now>
  {#snippet children(b)}
    {#if canRate(b, now)}
      <h2 id="how-h" tabindex="-1">Your answer</h2>
      <div class="row" role="group" aria-labelledby="how-h">
        {#each RATINGS as [id, label] (id)}<button type="button" class="lk-btn ghost pick" aria-pressed={b.rating === id} aria-disabled={busy} onclick={() => save(id, b.chips)}>{label}</button>{/each}
      </div>
      {#if b.rating}
        <h2 id="chips-h">Anything that stood out?</h2>
        <div class="row" role="group" aria-labelledby="chips-h">
          {#each Object.entries(AFTER.chips) as [id, label] (id)}<button type="button" class="lk-btn ghost pick" aria-pressed={b.chips.includes(id)} aria-disabled={busy}
            onclick={() => save(b.rating, b.chips.includes(id) ? b.chips.filter((c) => c !== id) : [...b.chips, id])}>{label}</button>{/each}
        </div>
        <button type="button" class="ghost" aria-disabled={busy} onclick={() => save(null, [])}>Take my answer back</button>
      {/if}
      <p class="small">You don't have to answer. The professional never sees it. Staff see only totals for {AFTER.groupOf} men together. You can change your answer or take it back until it is added to a total, a day or more after you last touched it. After that you can still take it back here, but the total stays. It doesn't have your name.</p>
      <a class="primary" href="/?screen=experts">Book another</a>
      <a class="ghost" href="/pros/{encodeURIComponent(b.expertHandle)}">Refer a brother</a>
      <p class="small"><a href="/bookings/share">Share how it went</a></p>
    {:else}<p>{whyBooking('not_yet')}</p>{/if}
    <a class="ghost" href="/ask-expert/report?who={encodeURIComponent(b.expertHandle)}">Report {b.expertHandle}</a>
  {/snippet}
</OneBooking>

<style>
  h2, p { margin: 0; }
  h2:focus { outline: none; }
  .small a { display: inline-flex; align-items: center; min-height: 48px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row .pick { width: auto; flex: 0 1 auto; min-height: 48px; }
  .pick[aria-pressed='true'] { background: var(--w-ember); color: var(--w-on-ember); }
</style>
