<svelte:options css="injected" />
<!-- R8: A18 Room settings in the approved look. Session C's real holder (v.roomHolderName, v.roomHolderAvatar) is read
     first; the design's own words and face are the fallback, as their seams do. An EMPTY avatar means nobody holds the
     room (session B's L428 contract): then no picture at all, never the design's face beside "No moderator yet". Today's switches (still real switches, announced as switches), the room
     moderator card, the join/leave button, its words and handlers (v). G122
     (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk lk-open" data-screen-label="A18 Room settings" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">{v.room.name}</div><p class="lk-sub">Room settings</p></div>
  </div>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-rows list">
      {#each v.roomSettings as rs}
        <button class="lk-row" data-action="rs.toggle" onclick={rs.toggle} role="switch" aria-checked={rs.knobLeft === '23px'}>
          <span class="tx"><b>{rs.title}</b><small>{rs.sub}</small></span>
          <span class="sw" class:on={rs.knobLeft === '23px'} aria-hidden="true"><i></i></span>
        </button>
      {/each}
    </div>
    <div class="held">
      <span class="lk-label">Held by</span>
      <div class="mod">{#if v.roomHolderAvatar !== ''}<img class="lk-av" src={v.roomHolderAvatar ?? '/avatars/a9.png'} alt="" width="42" height="42" />{/if}<span><b>{v.roomHolderName ?? 'James'}</b><span class="lk-meta">{v.moderatorTag}</span></span></div>
      <p class="lk-meta">He reads reports, not the room. He can remove a message and tell you why.</p>
    </div>
    <div class="out"><button class="lk-btn ghost wide" data-action="toggleRoomMembership" onclick={v.toggleRoomMembership}>{v.roomMembershipLabel}</button></div>
  </div>
</div>

<style>
  .lk-bar .lk-title { font-size: min(calc(38px * var(--lk-a)), 13vw); overflow-wrap: anywhere; }
  .list { margin-top: 24px; border-block: 1px solid var(--lk-hair); }
  .list .lk-row { padding-inline: var(--lk-m); overflow-wrap: anywhere; }
  .sw { width: 52px; height: 30px; flex: none; position: relative; border-radius: 15px; background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--t-line); }
  .sw i { position: absolute; top: 4px; left: 4px; width: 22px; height: 22px; border-radius: 50%; background: var(--t-line); }
  .sw.on { background: var(--w-ember); box-shadow: none; }
  .sw.on i { left: 26px; background: var(--w-on-ember); }
  .held { display: flex; flex-direction: column; gap: var(--rel-xs); padding: 24px var(--lk-m) 0; }
  .mod { display: flex; align-items: center; gap: var(--rel-sm); }
  .mod > span { display: flex; flex-direction: column; }
  .mod b { font: 500 calc(28px * var(--lk-a)) / 1.1 var(--lk-display); overflow-wrap: anywhere; }
  .mod > span { min-width: 0; }
  .out { padding: 24px var(--lk-m) 0; }
</style>
