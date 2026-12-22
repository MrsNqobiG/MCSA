<!-- N32 Notifications (layout first drafted by Gemini, batch 10; recovered 22 Dec 2026, G34). The room switches are real:
     the same "Notify me" as Room settings (operational.room_prefs), shown as changed only once the server has saved it.
     Nothing is pushed to a phone today, so quiet hours and the rest of the design are named as not built. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { loadRoomSwitches, saveRoomNotify, type RoomSwitch } from '$lib/recovered-client';

  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let rooms = $state<RoomSwitch[]>([]);
  let busy = $state('');
  let said = $state('');
  let failed = $state('');

  async function load() {
    view = 'loading';
    const r = await loadRoomSwitches(fetch);
    if (r.state === 'ok') rooms = r.rooms;
    view = r.state === 'not_found' ? 'error' : r.state;
  }
  onMount(load);

  async function flip(room: RoomSwitch) {
    if (busy) return;
    busy = room.id;
    said = '';
    failed = '';
    const saved = await saveRoomNotify(fetch, room.id, !room.notify);
    busy = '';
    if (saved === null) {
      failed = `Couldn't save that for ${room.name}. Check your signal and try again.`;
      return;
    }
    rooms = rooms.map((r) => (r.id === room.id ? { ...r, notify: saved } : r));
    said = `Saved. ${room.name}: ${saved ? 'on' : 'off'}.`;
  }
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
      {#if view === 'loading'}<p role="status">Getting your rooms…</p>
      {:else if view === 'signed_out'}
        <p role="status">Sign in to choose which rooms can reach you. Help never needs an account.</p>
        <a class="lk-btn wide" href="/signin">Sign in</a>
      {:else if view === 'error'}
        <p role="status">Couldn't get your rooms just now. Nothing was changed.</p>
        <button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>
      {:else if rooms.length === 0}
        <EmptyState icon="bell" text="You haven't joined a room yet." />
      {:else}
        <div class="panel">
          {#each rooms as r (r.id)}
            <button type="button" class="row" role="switch" aria-checked={r.notify} aria-disabled={busy !== ''} data-room={r.id} onclick={() => flip(r)}>
              <b>{r.name}</b><span class="word" aria-hidden="true">{busy === r.id ? 'Saving…' : r.notify ? 'On' : 'Off'}</span>
              <span class="sw" class:on={r.notify} aria-hidden="true"><i></i></span>
            </button>
          {/each}
        </div>
      {/if}
      <p class="said" role="status" aria-live="polite">{said}</p>
      {#if failed}<p class="err" role="alert">{failed}</p>{/if}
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
  .row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; padding: 10px 16px; border: 0; border-top: 1px solid var(--t-line); background: none; color: var(--t-text); font: inherit; text-align: left; cursor: pointer; }
  .row:first-child { border-top: 0; }
  .row b { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .sw { flex: none; width: 44px; height: 26px; padding: 2px; border: 1.5px solid var(--t-text); border-radius: 13px; box-sizing: border-box; }
  .sw i { display: block; width: 19px; height: 19px; border-radius: 50%; background: var(--t-text); }
  .sw.on { background: var(--t-text); }
  .sw.on i { margin-left: auto; background: var(--t-surface); }
  .small { color: var(--t-muted); margin: 0; }
  .said { min-height: 1.4em; margin: 0; font-weight: 700; }
  .err { margin: 0; font-weight: 700; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
