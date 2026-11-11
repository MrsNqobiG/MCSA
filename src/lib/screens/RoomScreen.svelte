<!-- R7: A10 Room (a Fireside) in the approved look. Today's tabs, members, resources, messages, Report on every message,
     the message box and every handler come from the same view model (v); only the look is new. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A10 Room">
  <div role="heading" aria-level="1" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">{v.room.name}</div>
  <header class="head">
    <div class="top">
      <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
      <button class="title" data-action="goRoomSettings" onclick={v.goRoomSettings}><span class="nm">{v.room.name}</span><span class="lk-meta">{v.room.desc}</span></button>
      <span class="lk-stack faces">{#each v.room.avs as a}<img src={a} alt="" width="28" height="28" />{/each}</span>
    </div>
    <div class="tabs">
      {#each v.roomTabs as rt}
        <button class="tab" class:on={rt.fg === 'var(--t-text)'} aria-pressed={rt.fg === 'var(--t-text)'} data-action="rt.pick" onclick={rt.pick}>{rt.label}</button>
      {/each}
    </div>
  </header>

  {#if v.roomIs.members}
    <div class="lk-scroll body" tabindex="0">
      <div class="lk-card lk-rows">
        {#each v.roomMembers as mb}
          <div class="lk-row"><span class="ring" style:--ring={mb.mood}><img class="lk-av" src={mb.av} alt="" width="40" height="40" /></span><span class="tx"><b>{mb.name}</b><small>{mb.role}</small></span></div>
        {/each}
      </div>
      <p class="lk-note">Members are listed by how recently they spoke. No join dates, no counts.</p>
    </div>
  {/if}
  {#if v.roomIs.resources}
    <div class="lk-scroll body" tabindex="0">
      {#each v.roomResources as rs}
        <div class="lk-card lk-pad res"><span class="lk-label">{rs.kind}</span><span class="rt">{rs.title}</span><span class="lk-meta">{rs.by}</span></div>
      {/each}
      <p class="lk-note">Pinned by the room's moderator. Verified experts can add here; members can't.</p>
    </div>
  {/if}
  {#if v.roomIs.feed}
    <div class="lk-scroll body msgs" tabindex="0">
      {#each v.room.msgs as m}
        <div class="msg" style:flex-direction={m.dir}>
          <span class="ring sm" style:--ring={m.mood}><img src={m.av} alt="" width="32" height="32" /></span>
          <div class="bub-wrap"><div class="who" style:text-align={m.align}>{m.name}</div><div class="bub" style:background={m.bg} style:color={m.fg}>{m.text}</div></div>
        </div>
        <div class="rep" style:flex-direction={m.dir}><button class="report" data-action="m.report" onclick={m.report}><Icon name="flag" size={16} />Report</button></div>
      {/each}
      <p class="lk-note">Report any message with a long press. A room moderator reads reports, not the room.</p>
    </div>
  {/if}
  <div class="compose">
    <input value={v.roomText} oninput={v.onRoomText} placeholder="Say something, mfethu" />
    <button class="lk-ibtn fill send" data-action="sendRoomMsg" onclick={v.sendRoomMsg} aria-label={v.a11y.send}><Icon name="send" /></button>
  </div>
</div>

<style>
  .head { padding: 52px 0 0; background: var(--t-surface); box-shadow: var(--lk-lift); position: relative; z-index: 1; }
  .top { display: flex; align-items: center; gap: var(--rel-xs); padding: 0 16px 0 8px; }
  .title { flex: 1; min-width: 0; min-height: 48px; display: flex; flex-direction: column; justify-content: center; border: 0; background: transparent; padding: 0; text-align: left; color: var(--t-text); }
  .nm { font: 500 calc(26px * var(--lk-a)) / 1.05 var(--lk-display); overflow-wrap: anywhere; }
  .faces img { width: 28px; height: 28px; }
  .tabs { display: flex; gap: var(--rel-md); padding: 6px 20px 0; overflow-x: auto; scrollbar-width: none; }
  .tab { min-height: 48px; padding: 0 2px; border: 0; border-bottom: 3px solid transparent; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(14px * var(--lk-a)); white-space: nowrap; }
  .tab.on { color: var(--t-text); border-bottom-color: var(--w-ember); }
  .body { padding-top: 14px; padding-bottom: calc(96px * var(--lk-a)); }
  .ring { width: 44px; height: 44px; flex: none; border-radius: 50%; padding: 2px; background: var(--ring); }
  .ring.sm { width: 36px; height: 36px; }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .res { display: flex; flex-direction: column; gap: 4px; }
  .rt { font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); }
  .msgs { display: flex; flex-direction: column; gap: var(--rel-xs); padding-left: 16px; padding-right: 16px; }
  .msg { display: flex; gap: var(--rel-sm); align-items: flex-end; }
  .bub-wrap { max-width: 78%; }
  .who { margin: 0 6px 4px; color: var(--t-line); font-size: calc(11.5px * var(--lk-a)); }
  .bub { padding: 11px 15px; border-radius: 18px; font-size: calc(15.5px * var(--lk-a)); line-height: 1.45; box-shadow: var(--lk-lift); overflow-wrap: anywhere; }
  .rep { display: flex; }
  .report { margin-left: auto; min-height: 48px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border: 0; border-radius: 3px; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(12.5px * var(--lk-a)); }
  .rep[style*="row-reverse"] .report { margin-left: 0; margin-right: auto; }
  .compose { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; gap: var(--rel-xs); padding: 10px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-surface); box-shadow: 0 -10px 30px -18px color-mix(in srgb, var(--w-copper-deep) 40%, transparent); }
  .compose input { flex: 1; min-width: 0; min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: inherit; font-size: calc(15px * var(--lk-a)); outline: none; }
  .compose input::placeholder { color: var(--t-line); }
  .compose input:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
</style>
