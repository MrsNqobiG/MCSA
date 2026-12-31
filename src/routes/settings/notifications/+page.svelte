<!-- N32 Notifications (layout first drafted by Gemini, batch 10; recovered 22 Dec 2026, G34). The room switches are real:
     the same "Notify me" as Room settings (operational.room_prefs), shown as changed only once the server has saved it.
     F392: the one line on his phone, its time and his quiet hours are at /settings/reminders. -->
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
    <p class="lede">Notifications wait for you inside the app. Your phone's lock screen shows nothing unless you turn that on.</p>

    <!-- F508, F517: his rooms are last, because the list comes later and pushed every link under it away from his finger -->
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

    <p><a class="back" href="/messages/lock-preview">What a lock screen would show</a></p>
    <p><a class="back" href="/?screen=notifs">See your notifications</a></p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>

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
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  .panel { border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .pad { padding: 14px 16px; }
  ul { margin: 0; padding-left: 20px; }
  li { margin: 6px 0; }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
