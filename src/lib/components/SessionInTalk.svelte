<!-- MS-23 (L1137): above a conversation with a professional, the session it is about. Only what GET /api/bookings says. No answer: nothing
     is shown, because a guess about a session would be worse than none. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { loadMyBookings, nextSession, when, type Booking } from '$lib/bookings-flow.js';
  let { handle }: { handle: string } = $props();
  let next = $state<Booking | null>(null), known = $state(false);
  onMount(async () => {
    const r = await loadMyBookings(fetch);
    if (r.state !== 'ok') return;
    next = nextSession(r.bookings.filter((b) => b.expertHandle === handle), Date.now()); known = true;
  });
</script>

{#if known}
  <section aria-label="Your session" data-screen-code="MS-23">
    {#if next}<p><b>Your session: {when(next)}</b><br />{next.mode}</p>
      <p class="go"><a href="/bookings/session">How it works</a> <a href="/bookings/change?id={encodeURIComponent(next.id)}">Change or cancel</a></p>
    {:else}<p>You have no session coming up with {handle}.</p><p class="go"><a href="/bookings">My bookings</a></p>{/if}
    <p class="small">This is for your sessions, and may not be read at once. If you need someone now, use "I need help now" at the top.</p>
  </section>
{/if}

<style>
  section { padding: 14px 0; border-block: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 6px; }
  p { margin: 0; overflow-wrap: anywhere; }
  .go { display: flex; flex-wrap: wrap; gap: 0 20px; }
  .go a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
</style>
