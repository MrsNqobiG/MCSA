<svelte:options css="injected" />
<!-- R8: A15 Member profile in the approved look. Today's words, Block, Report, the earned-message button, Give Respect,
     shared rooms, recent posts and every handler (v). U11: Block is real (label from the server's answer), Give Respect says
     where respect lives, and the rooms say when they are loading, failed or empty. G116
     (docs/design/fire-2026-12-25): open rows; only the look changed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  /** @type {HTMLElement | undefined} */
  let roomsHead = $state();
  // review U11: Try again disappears while it loads, so his focus moves to the rooms heading (it stays; the line under it changes)
  function retry() { v.member.retry?.(); roomsHead?.focus(); }
</script>

<div class="lk lk-open" data-screen-label="A15 Member profile" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="acts"><button class="quiet" data-action="member.block" onclick={v.member.block} disabled={v.member.blockReady === false}>{v.member.blockLabel ?? 'Block'}</button>{#if v.member.muteHref}<a class="quiet" href={v.member.muteHref}>Mute</a>{/if}<button class="quiet" data-action="reportMember" onclick={v.reportMember}><Icon name="flag" size={16} />Report</button></div>
  </div>
  <div class="lk-scroll" tabindex="0">
    <div class="me">
      <span class:lk-scene={v.member.scene} data-backdrop={v.member.scene}><span class="ring" style:--ring={v.member.mood}><img src={v.member.av} alt="" width="168" height="168" /></span></span>
      <div class="lk-title" role="heading" aria-level="1">{v.member.name}</div>
      <p class="lk-meta">{v.member.meta}</p>
      <p class="bio">{v.member.bio}</p>
      <p class="said" role="status">{v.member.said ?? ''}</p>
      <div class="btns">
        <button class="lk-btn grow" style:background={v.member.msgBg} style:color={v.member.msgFg} data-action="member.message" onclick={v.member.message}>{v.member.msgLabel}</button>
        <button class="lk-btn ghost grow" data-action="member.respect" onclick={v.member.respect}>Give Respect</button>
      </div>
    </div>
    <div class="lk-sec"><h2 tabindex="-1" bind:this={roomsHead}>Rooms you share</h2></div>
    {#if v.member.rooms.length}<div class="lk-chips">{#each v.member.rooms as r}<span class="lk-chip quiet-chip">{r}</span>{/each}</div>{/if}
    <!-- review U11: the live region is always there, so a change of words is announced -->
    <div class="lk-pad note" role="status" data-state={v.member.roomsNote ? v.member.roomsState : undefined} hidden={!v.member.roomsNote}>{v.member.roomsNote ?? ''}</div>
    {#if v.member.retry}<div class="retry"><button class="quiet" data-action="member.retry" onclick={retry}>{v.member.retryLabel}</button></div>{/if}
    {#if v.member.shoutouts?.length}
      <div class="lk-sec"><h2>Shoutouts</h2></div>
      {#each v.member.shoutouts as s}<article class="post" data-shoutout><span class="lk-meta">{s.from}{s.reason ? ` · ${s.reason}` : ''}</span><p class="txt">“{s.line}”</p>{#if s.report}<button class="quiet" data-action="shoutout.report" onclick={s.report}><Icon name="flag" size={16} />Report this shoutout</button>{/if}</article>{/each}
    {/if}
    <div class="lk-sec"><h2>Recent</h2></div>
    {#each v.member.posts as p}
      <article class="post"><span class="lk-meta">{p.room} · {p.time}</span><p class="txt">{p.text}</p></article>
    {/each}
    {#if v.member.postsNote}<p class="lk-pad note">{v.member.postsNote}</p>{/if}
    <p class="lk-note">No follower counts, no reputation score. What he's said is the whole profile.</p>
  </div>
</div>

<style>
  .acts { margin-left: auto; display: flex; gap: var(--rel-xs); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; gap: 6px; padding: 0 12px; border: 0; border-radius: 3px; background: var(--t-wash); color: var(--t-text); font-weight: 600; font-size: calc(12.5px * var(--lk-a)); }
  .me { display: flex; flex-direction: column; align-items: flex-start; gap: var(--rel-xs); padding: 8px var(--lk-m) 0; }
  .me .lk-title { font-size: min(calc(40px * var(--lk-a)), 15vw); overflow-wrap: anywhere; }
  .ring { display: block; width: 176px; height: 176px; border-radius: 50%; padding: 4px; background: var(--ring); margin-bottom: 8px; }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .bio { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; margin-top: 4px; }
  .btns { display: flex; flex-wrap: wrap; gap: var(--rel-xs); width: 100%; margin-top: 10px; }
  .grow { flex: 1 1 calc(130px * var(--lk-a)); min-width: 0; } /* at large text one under the other, so no word is cut */
  .lk-chips { padding-inline: var(--lk-m); }
  .quiet-chip { box-shadow: none; background: var(--t-wash); cursor: default; }
  .post { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; margin-inline: var(--lk-m); padding: 16px 0; border-top: 1px solid var(--lk-hair); }
  .quiet:disabled { opacity: 0.6; }
  .said:empty, .note[hidden] { display: none; }
  .retry { padding: 0 var(--lk-m) 12px; }
  .said { font-weight: 600; font-size: calc(14px * var(--lk-a)); line-height: 1.4; }
  .note { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rel-xs); color: var(--t-text); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .txt { overflow-wrap: anywhere; font-size: calc(17px * var(--lk-a)); line-height: 1.5; }
</style>
