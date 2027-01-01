<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N32 Notifications (layout first drafted by Gemini, batch 10; recovered 22 Dec 2026, G34). The room switches are real:
     the same "Notify me" as Room settings (operational.room_prefs), shown as changed only once the server has saved it.
     F392: the one line on his phone, its time and his quiet hours are at /settings/reminders. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import KindSwitches from '$lib/components/KindSwitches.svelte';
  import RoomSwitches from '$lib/components/RoomSwitches.svelte';

  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
</script>

<svelte:head><title>Notifications · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="notif lk-open" data-screen-code="N32" data-state={view}>
    <h1>Notifications</h1>
    <p class="lede">Notifications wait for you inside the app. Your phone's lock screen shows nothing unless you turn that on.</p>

    <!-- F508, F517: what he hears about and his rooms are last, because those lists come later and pushed every link under it away from his finger -->
    <section aria-labelledby="n32-phone">
      <h2 id="n32-phone">On your phone</h2>
      <p class="small">One neutral line a day, at a time you pick, only if something is waiting.</p>
      <a class="lk-btn ghost" href="/settings/reminders">Tell me on my phone</a>
    </section>

    <section class="panel pad" aria-labelledby="n32-later" data-not-built>
      <h2 id="n32-later">Not available yet</h2>
      <ul>
        <li>Supportive messages and SMS reminders.</li>
      </ul>
      <p class="small">Neither is working today, so there is nothing to switch on.</p>
    </section>

    <p><a class="back" href="/messages/notifications-ask" data-ask-link>Notifications on your phone</a></p>
    <p><a class="back" href="/settings/messages">Messages and privacy</a></p>
    <p><a class="back" href="/messages/lock-preview">What a lock screen would show</a></p>
    <p><a class="back" href="/?screen=notifs">See your notifications</a></p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>

    <section aria-labelledby="n32-kinds" hidden={view === 'signed_out'}>
      <h2 id="n32-kinds">What you hear about</h2>
      <KindSwitches />
      <p class="small">Bookings, a moderator's decision, and anything waiting for your answer always come through.</p>
    </section>

    <section aria-labelledby="n32-rooms">
      <h2 id="n32-rooms">Your rooms</h2>
      <p class="small">When a room is on, you see replies and Respect on your posts there.</p>
      <RoomSwitches key="notify" bind:view signedOut="Sign in to choose which rooms can reach you." empty="You haven't joined a room yet." />
      <p class="small">Private Firesides are not listed here, so nobody reads their names over your shoulder.</p>
    </section>
  </main>
</LookPage>

<style>
  .notif { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel { border-block: 1px solid var(--lk-hair); }
  .pad { padding: 14px 0; }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
