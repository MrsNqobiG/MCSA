<!-- G36: one switch for each of his rooms, shared by Notifications (N32, "Notify me") and Edit profile (N14, "Show this room
     on my profile"): the same server switches as Room settings. A switch moves only once the server has saved it. -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { loadRoomSwitches, saveRoomSwitch, type RoomSwitch, type SwitchKey } from '$lib/recovered-client';

  /** F517: `after`: what stands above it is there, so no switch moves under his finger */
  let { key, signedOut, empty, after = true, view = $bindable('loading') }: { after?: boolean; key: SwitchKey; signedOut: string; empty: string; view?: 'loading' | 'ok' | 'signed_out' | 'error' } = $props();
  let rooms = $state<RoomSwitch[]>([]);
  let busy = $state('');
  let said = $state('');
  let failed = $state('');

  async function load() {
    view = 'loading';
    const r = await loadRoomSwitches(fetch);
    if (r.state === 'ok') rooms = key === 'showOnProfile' ? r.rooms.filter((x) => !x.neverOnProfile) : r.rooms;
    view = r.state === 'not_found' ? 'error' : r.state;
  }
  onMount(load);

  async function flip(room: RoomSwitch) {
    if (busy) return;
    busy = room.id;
    said = '';
    failed = '';
    const saved = await saveRoomSwitch(fetch, room.id, key, !room[key]);
    busy = '';
    if (saved === null) {
      failed = `Couldn't save that for ${room.name}. Check your signal and try again.`;
      return;
    }
    rooms = rooms.map((r) => (r.id === room.id ? { ...r, [key]: saved } : r));
    said = `Saved. ${room.name}: ${saved ? 'on' : 'off'}.`;
  }
</script>

{#if view === 'loading' || (view === 'ok' && !after)}<p role="status">Getting your rooms…<Slow /></p>
{:else if view === 'signed_out'}
  <p role="status">{signedOut} Help never needs an account.</p>
  <a class="lk-btn wide" href="/signin">Sign in</a>
{:else if view === 'error'}
  <p role="status">Couldn't get your rooms just now. Nothing was changed.</p>
  <button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>
{:else if rooms.length === 0}
  <EmptyState icon="bell" text={empty} />
{:else}
  <div class="panel">
    {#each rooms as r (r.id)}
      <button type="button" class="row" role="switch" aria-checked={r[key]} aria-disabled={busy !== ''} data-room={r.id} onclick={() => flip(r)}>
        <b>{r.name}</b><span class="word" aria-hidden="true">{busy === r.id ? 'Saving…' : r[key] ? 'On' : 'Off'}</span>
        <span class="sw" class:on={r[key]} aria-hidden="true"><i></i></span>
      </button>
    {/each}
  </div>
{/if}
<p class="said" role="status" aria-live="polite">{said}</p>
{#if failed}<p class="err" role="alert">{failed}</p>{/if}

<style>
  .panel { border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; padding: 10px 16px; border: 0; border-top: 1px solid var(--t-line); background: none; color: var(--t-text); font: inherit; text-align: left; cursor: pointer; }
  .row:first-child { border-top: 0; }
  .row b { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .sw { flex: none; width: 44px; height: 26px; padding: 2px; border: 1.5px solid var(--t-text); border-radius: 13px; box-sizing: border-box; }
  .sw i { display: block; width: 19px; height: 19px; border-radius: 50%; background: var(--t-text); }
  .sw.on { background: var(--t-text); }
  .sw.on i { margin-left: auto; background: var(--t-surface); }
  .said { min-height: 1.4em; margin: 0; font-weight: 700; }
  .err { margin: 0; font-weight: 700; }
</style>
