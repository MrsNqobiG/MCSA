<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- HP-27 Reminders (F21, 22 Dec 2026): a line in his Notifications the day before and in the last hour, only if he asks. No SMS and
     no phone number (operator). F392: also on his phone, once he turned that on in Notifications. The line says nothing about what is booked. -->
<script lang="ts">
  import OneBooking from '$lib/components/OneBooking.svelte';
  import { Toggle } from '$lib/look/kit/index.js';
  import { canCancel, changeBooking, isPast, whyBooking, type Booking } from '$lib/bookings-flow.js';

  let one = $state<ReturnType<typeof OneBooking>>();
  let booking = $state<Booking | null>(null), now = $state(0), said = $state(''), busy = $state(false);
  let day = $state(false), hour = $state(false);
  let known = $state<{ day: boolean; hour: boolean } | null>(null); // what the server holds
  $effect(() => { if (booking && !known) { known = { day: booking.remindDay, hour: booking.remindHour }; day = known.day; hour = known.hour; } });
  $effect(() => { if (known && !busy && (day !== known.day || hour !== known.hour)) void save({ day, hour }); });
  async function save(want: { day: boolean; hour: boolean }) {
    if (!booking) return;
    busy = true; said = '';
    const r = await changeBooking(fetch, { remind: booking.id, ...want });
    if (r.ok) { known = want; booking = { ...booking, remindDay: want.day, remindHour: want.hour }; } // a second switch he moved meanwhile stays moved: the effect sends it next
    else {
      if (r.reason === 'offline' && await one?.load()) known = { day: booking.remindDay, hour: booking.remindHour }; // it may be saved or not: ask what holds
      day = known?.day ?? false; hour = known?.hour ?? false; // in one step with `busy`
    }
    busy = false;
    said = r.ok ? 'Saved.' : whyBooking(r.reason);
  }
</script>

<OneBooking bind:this={one} code="HP-27" title="Reminders" lead="A line in your notifications here in the app. It doesn't say what you booked or with whom." {said} bind:booking bind:now>
  {#snippet children(b)}
    {@const late = !!b.startsAt && Date.parse(b.startsAt) - now < 3_600_000}
    {#if canCancel(b) && !isPast(b, now) && known}
      <div class="set">
        <Toggle bind:checked={day} label="The day before" detail={late ? 'Too late for this one now' : undefined} disabled={late} />
        <Toggle bind:checked={hour} label="In the last hour" />
      </div>
      {#if day || hour}<p><a class="lk-btn ghost" href="/settings/reminders" data-to-phone>Tell me on my phone too</a></p>{/if}
      <p class="small">{b.offered ? 'They start once you say yes to the time. ' : b.status === 'requested' ? 'They start once the professional confirms. ' : ''}If the session is less than a day away, the first one comes straight away. You see them when you open MCSA. We never ask for your phone number.</p>
    {:else}<p>There is nothing to be reminded of for this booking.</p>{/if}
  {/snippet}
</OneBooking>

<style>
  .set { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
  p { margin: 0; }
</style>
