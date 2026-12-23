<!-- N32 Notifications (layout first drafted by Gemini, batch 10; recovered 22 Dec 2026, G34). The room switches are real:
     the same "Notify me" as Room settings (operational.room_prefs), shown as changed only once the server has saved it.
     Nothing is pushed to a phone today, so quiet hours and the rest of the design are named as not built. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import RoomSwitches from '$lib/components/RoomSwitches.svelte';

  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
</script>

<svelte:head><title>Notifications · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="notif" data-screen-code="N32" data-state={view}>
    <h1>Notifications</h1>
    <p class="lede">Notifications wait for you inside the app. Nothing is sent to your phone's lock screen.</p>

    <section aria-labelledby="n32-rooms">
      <h2 id="n32-rooms">Your rooms</h2>
      <p class="small">When a room is on, you see replies and Respect on your posts there.</p>
      <RoomSwitches key="notify" bind:view signedOut="Sign in to choose which rooms can reach you." empty="You haven't joined a room yet." />
      <p class="small">Private Firesides are not listed here, so nobody reads their names over your shoulder.</p>
    </section>

    <section class="panel pad" aria-labelledby="n32-later" data-not-built>
      <h2 id="n32-later">Not built yet</h2>
      <ul>
        <li>Quiet hours. The plan is 22:00 to 07:00, and you will be able to change it.</li>
        <li>Notifications on your phone when the app is closed.</li>
        <li>Supportive messages and SMS reminders.</li>
      </ul>
      <p class="small">None of these is working today, so there is nothing to switch on.</p>
    </section>

    <p><a class="back" href="/messages/notifications-ask" data-ask-link>Notifications on your phone</a></p>
    <p><a class="back" href="/settings/messages-privacy" data-mp-link>Messages and privacy</a></p>
    <p><a class="back" href="/messages/lock-preview">What a lock screen would show</a></p>
    <p><a class="back" href="/?screen=notifs">See your notifications</a></p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .notif { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  .panel { border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .pad { padding: 14px 16px; }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
