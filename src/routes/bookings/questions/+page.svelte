<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- HP-31 Two quick questions (F21, 22 Dec 2026): once, after his first confirmed booking, skippable. The answers are kept with no
     name, no booking and no time. Skip and Done both mean it is never asked again. -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import OneBooking from '$lib/components/OneBooking.svelte';
  import { AFTER, changeBooking, whyBooking, type Booking } from '$lib/bookings-flow.js';

  let one = $state<ReturnType<typeof OneBooking>>();
  let booking = $state<Booking | null>(null), said = $state(''), busy = $state(false);
  let first = $state<boolean | null>(null), stopped = $state<string | null>(null);
  async function send(skip: boolean) {
    if (busy) return;
    if (!skip && first === null && stopped === null) { await one?.say('Pick an answer, or skip.'); return; }
    busy = true; said = '';
    const r = await changeBooking(fetch, { first: skip ? null : first, stopped: skip ? null : stopped, skip });
    if (r.ok) { await goto('/bookings'); return; }
    const sure = (r.reason === 'offline' || r.reason === 'not_now') && await one?.load();
    busy = false;
    if (booking && !booking.askFirst) one?.top(); // the form has gone
    await one?.say(r.reason !== 'offline' ? whyBooking(r.reason) : !sure ? whyBooking('offline') : booking?.askFirst ? whyBooking('error') : 'Saved. Thank you.');
  }
</script>

<OneBooking bind:this={one} code="HP-31" title="Two quick questions" lead="Your answers help us see what keeps men away. They are kept without your name, your booking or the time." bind:said bind:booking>
  {#snippet children(b)}
    {#if b.askFirst}
      <form onsubmit={(e) => { e.preventDefault(); void send(false); }}>
        <fieldset><legend>Is this your first time talking to a professional?</legend>
          <label><input type="radio" name="first" value={true} bind:group={first} />{' '}Yes</label>
          <label><input type="radio" name="first" value={false} bind:group={first} />{' '}No</label></fieldset>
        <fieldset><legend>What nearly stopped you?</legend>
          {#each Object.entries(AFTER.stopped) as [id, label] (id)}<label><input type="radio" name="stopped" value={id} bind:group={stopped} />{' '}{label}</label>{/each}</fieldset>
        <button type="submit" class="primary" aria-disabled={busy}>Done</button>
        <button type="button" class="ghost" aria-disabled={busy} onclick={() => send(true)}>Skip</button>
      </form>
    {:else}<p>Nothing to answer here.</p>{/if}
  {/snippet}
</OneBooking>

<style>
  p { margin: 0; }
  form { display: flex; flex-direction: column; gap: 16px; }
  fieldset { margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px; }
  legend { padding: 0 0 8px; font-weight: 700; }
  label { display: flex; align-items: center; gap: 10px; min-height: 48px; margin: 0; padding: 0 14px; border-radius: var(--lk-radius-btn); background: none; box-shadow: inset 0 0 0 1px var(--t-line); }
  input { width: 20px; height: 20px; min-height: 0; margin: 0; flex: none; accent-color: var(--t-accent); }
</style>
