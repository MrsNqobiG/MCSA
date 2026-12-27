<!-- R7: A10 Room (a Fireside) in the approved look. Today's tabs, members, resources, messages, Report on every message,
     the message box and every handler come from the same view model (v); only the look is new. Since 25 Dec the head is the band he
     tapped on Rooms (docs/design/fire-2026-12-25); the messages below it are the next step. -->
<script>
  import { onMount } from 'svelte';
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  let { v } = $props();
  const SLOT = new Set(['father', 'mind', 'rel', 'growth', 'money', 'faith', 'bmj']);
  // G67: Send waits until it works, and words typed before the app started are kept (and seen like any others)
  const early = typeof document === 'undefined' ? '' : (/** @type {HTMLInputElement | null} */ (document.querySelector('[data-screen-label="A10 Room"] .compose input'))?.value ?? '');
  let ready = $state(false);
  onMount(() => { if (early && early !== v.roomText) v.onRoomText({ target: { value: early } }); ready = true; });
</script>

<div class="lk lk-open" data-screen-label="A10 Room" data-motion>
  <div role="heading" aria-level="1" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">{v.room.name}</div>
  <header class="head">
    <div class="top lk-band lk-dark-zone">
      {#if SLOT.has(v.room.id)}<Photo slot={`room-${v.room.id}`} w={v.room.id === 'bmj' ? 720 : 340} h={v.room.id === 'bmj' ? 360 : 420} />{/if}
      <button class="lk-ibtn flat lk-on-photo" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
      <button class="title lk-on-photo" data-action="goRoomSettings" onclick={v.goRoomSettings}><span class="nm">{v.room.name}</span><span class="lk-meta">{v.room.desc}</span></button>
      <span class="lk-stack faces lk-on-photo">{#each v.room.avs as a}<img src={a} alt="" width="28" height="28" />{/each}</span>
    </div>
    <div class="tabs">
      {#each v.roomTabs as rt}
        <button class="tab" class:on={rt.fg === 'var(--t-text)'} aria-pressed={rt.fg === 'var(--t-text)'} data-action="rt.pick" onclick={rt.pick}>{rt.label}</button>
      {/each}
    </div>
  </header>

  {#if v.roomIs.members}
    <div class="lk-scroll body" tabindex="0">
      <div class="lk-rows open">
        {#each v.roomMembers as mb}
          <div class="lk-row"><span class="ring" style:--ring={mb.mood}><img class="lk-av" src={mb.av} alt="" width="40" height="40" /></span><span class="tx"><b>{mb.name}</b><small>{mb.role}</small></span></div>
        {/each}
      </div>
      <p class="lk-note">Members are listed by how recently they spoke. No join dates, no counts.</p>
    </div>
  {/if}
  {#if v.roomIs.resources}
    <div class="lk-scroll body" tabindex="0">
      {#if v.roomLinks}<nav class="lk-chips" aria-label="About this Fireside"><a class="lk-chip" href="/firesides/rules?room={v.roomLinks}">Rules and pins</a>{#if v.weeklyFireside}<a class="lk-chip" href="/firesides/ritual?room={v.roomLinks}">Weekly Fireside</a>{/if}</nav>{/if}
      {#each v.roomResources as rs}
        <div class="res"><span class="lk-label">{rs.kind}</span><span class="rt">{rs.title}</span><span class="lk-meta">{rs.by}</span></div>
      {/each}
      <p class="lk-note">Pinned by the room's moderator. Verified experts can add here; members can't.</p>
    </div>
  {/if}
  {#if v.roomIs.feed}
    <div class="lk-scroll body msgs" tabindex="0">
      {#if v.rulesSheet}<nav class="lk-chips now" aria-label="About this Fireside"><a class="lk-chip" href="/firesides/rules?room={v.roomLinks}&first=1">You're in. Read the rules of this Fireside</a></nav>
      {:else if v.weeklyFireside?.state === 'live'}<nav class="lk-chips now" aria-label="About this Fireside"><a class="lk-chip" href="/firesides/ritual?room={v.roomLinks}">The weekly Fireside is on now</a></nav>{/if}
      <!-- a thread list (operator, 11 Nov: "looks like Twitter/Reddit"): one full-width row per message, his own rows marked
           by the design's own "mine" colour as a quiet background, Report on every row -->
      {#if v.roomNote}<p class="lk-note" role="status">{v.roomNote}</p>{/if}
      {#if v.roomRetry}<div class="lk-chips now"><button class="lk-chip" data-action="roomRetry" onclick={v.roomRetry}>Try again</button></div>{/if}
      <div class="thread" role="list">
      {#each v.room.msgs as m}
        <div class="msg" class:mine={m.dir === 'row-reverse'} role="listitem">
          <span class="ring" style:--ring={m.mood}><img src={m.av} alt="" width="44" height="44" /></span>
          <div class="col">
            <div class="who">{m.name}</div>
            <div class="txt">{m.text}</div>
            <div class="rep">{#if m.again}<span class="lk-meta" role="status">Not posted.</span><button class="report" data-action="again" onclick={m.again}>Try again</button><button class="report" data-action="drop" onclick={m.drop}>Remove</button>{:else if m.sending}<span class="lk-meta">Sending…</span>{/if}{#if m.open}<button class="report" data-action="m.open" onclick={m.open}><Icon name="message" size={16} />Replies</button>{/if}{#if !m.again && !m.sending}<button class="report" data-action="m.report" onclick={m.report}><Icon name="flag" size={16} />Report</button>{/if}</div>
          </div>
        </div>
      {/each}
      </div>
      <p class="lk-note">Report any message with a long press. A room moderator reads reports, not the room.</p>
    </div>
  {/if}
  {#if !v.roomClosed}<div class="compose">
    {#key v.room.id}<HeavyOffer text={v.roomText} verb="send" />{/key}
    <input value={v.roomText} oninput={v.onRoomText} placeholder="Say something, mfethu" />
    <button class="lk-ibtn fill send" disabled={!ready} data-action="sendRoomMsg" onclick={v.sendRoomMsg} aria-label={v.a11y.send}><Icon name="send" /></button>
  </div>{/if}
</div>

<style>
  .head { background: var(--t-page); border-bottom: 1px solid var(--lk-hair); position: relative; z-index: 1; }
  .top { display: flex; flex-wrap: wrap; align-items: flex-end; align-content: flex-end; gap: 4px; min-height: 144px; padding: 48px var(--lk-m) 16px calc(var(--lk-m) - 12px); view-transition-name: lk-room; }
  /* very large text: the faces go under the name before a word is broken */
  .title { flex: 1 1 min-content; min-width: 0; min-height: 48px; display: flex; flex-direction: column; justify-content: center; border: 0; background: transparent; padding: 0; text-align: left; color: var(--t-text); }
  .nm { font: 500 calc(32px * var(--lk-a)) / 1.05 var(--lk-display); overflow-wrap: break-word; }
  .faces { margin-left: auto; }
  .faces img { width: 28px; height: 28px; }
  .tabs { display: flex; gap: var(--rel-2xs); padding: 8px var(--lk-m); overflow-x: auto; scrollbar-width: none; }
  .tab { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(14px * var(--lk-a)); white-space: nowrap; }
  .tab.on { color: var(--t-text); background: var(--t-wash); }
  .body { padding-top: 14px; padding-bottom: calc(96px * var(--lk-a)); }
  .ring { width: 44px; height: 44px; flex: none; border-radius: 50%; padding: 2px; background: var(--ring); }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .open .lk-row { padding-inline: var(--lk-m); }
  .res { display: flex; flex-direction: column; gap: 4px; padding: 20px var(--lk-m); border-bottom: 1px solid var(--lk-hair); }
  .rt { font: 500 calc(21px * var(--lk-a)) / 1.15 var(--lk-display); }
  .msgs { padding-left: 0; padding-right: 0; padding-top: 0; }
  .msg { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 0 14px; padding: 20px var(--lk-m) 6px; border-bottom: 1px solid var(--lk-hair); }
  .msg.mine { background: var(--t-wash); }
  .col { min-width: 0; }
  .who { font-weight: 700; color: var(--t-text); font-size: calc(14.5px * var(--lk-a)); line-height: 1.3; }
  .txt { margin-top: 4px; font-size: calc(17.5px * var(--lk-a)); line-height: 1.45; text-wrap: pretty; color: var(--t-text); overflow-wrap: anywhere; }
  .rep { display: flex; flex-wrap: wrap; align-items: center; gap: 0 18px; }
  .report { min-height: 48px; display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(12.5px * var(--lk-a)); }
  .compose { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; gap: var(--rel-xs); padding: 10px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-surface); box-shadow: 0 -10px 30px -18px color-mix(in srgb, var(--w-copper-deep) 40%, transparent); }
  /* F165: the help offer sits above the box, and the thread can still scroll clear of it */
  .compose:has(:global(.heavy-offer)) { flex-wrap: wrap; }
  .compose > :global(.heavy-offer) { flex: 0 0 100%; box-sizing: border-box; }
  .lk:has(:global(.heavy-offer)) .body { padding-bottom: calc(260px * var(--lk-a)); }
  .compose input { flex: 1; min-width: 0; min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: inherit; font-size: calc(15px * var(--lk-a)); outline: none; }
  .compose input::placeholder { color: var(--t-line); }
  .compose input:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .now { justify-content: center; padding: 12px 16px; }
  .now a { text-decoration: none; }
</style>
