<svelte:options css="injected" />
<!-- R8: A24 Book a session in the approved look. Today's words, the way to talk, day and time choices (unavailable times
     stay disabled, struck through and named "not available"), the confirm button with its own state, and handlers (v). G122: the choices keep
     their cards (operator, 26 Dec); at large text the days take a second line, so none is squeezed. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  /** @type {HTMLElement | undefined} */ let body;
  const on = (/** @type {{ border?: string }} */ x) => x.border === 'var(--t-text)';
</script>

<div class="lk" data-screen-label="A24 Book a session" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="t" role="heading" aria-level="1">Book with {v.expert.name}</div><p class="lk-sub">45 minutes · free</p></div>
    <img class="lk-av" src={v.expert.av} alt="" width="44" height="44" />
  </div>
  <div class="lk-scroll body" tabindex="0" bind:this={body}>
    <div class="grp"><span class="lk-label">How would you like to talk?</span>
      <div class="row">{#each v.bookModes as bm}<button class="pick" aria-pressed={on(bm)} data-action="bm.pick" onclick={bm.pick}>{bm.label}</button>{/each}</div></div>
    <!-- L967: until a real professional's own calendar is there, no day or time is shown; the button goes, so the focus moves here -->
    <p class="said" role="status">{v.bookWait?.text ?? v.bookNote ?? ''}</p>
    {#if v.bookWait}
      {#if v.bookWait.go}<button class="lk-btn" data-action="bookWait.go" onclick={() => { body?.focus(); v.bookWait.go(); }}>{v.bookWait.label}</button>{/if}
    {:else}
    <div class="grp"><span class="lk-label">Day</span>
      <div class="row">{#each v.bookDays as bd}<button class="pick day" aria-pressed={on(bd)} data-action="bd.pick" onclick={bd.pick}><span class="lk-meta">{bd.dow}</span><span class="d">{bd.d}</span></button>{/each}</div></div>
    <div class="grp"><span class="lk-label">Time</span>
      <div class="times">{#each v.bookTimes as bt}<button class="pick" class:off={bt.off} aria-pressed={on(bt)} data-action="bt.pick" onclick={bt.pick} disabled={bt.off} aria-label={bt.off ? `${bt.label}, not available` : undefined}>{bt.label}</button>{/each}</div></div>
    {/if}
    <p class="lk-meta note">Miss it and nothing happens — no strike, no fee. Tell him if you can, that's all.</p>
  </div>
  {#if !v.bookWait}<div class="foot"><button class="lk-btn wide" style:background={v.bookBg} style:color={v.bookFg} data-action="confirmBooking" onclick={v.confirmBooking}>{v.bookLabel}</button></div>{/if}
</div>

<style>
  .t { font: 500 min(calc(28px * var(--lk-a)), 13vw) / 1.05 var(--lk-display); overflow-wrap: anywhere; }
  .body { display: flex; flex-direction: column; gap: 22px; padding: 18px 20px calc(130px * var(--lk-a)); }
  .grp { display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: var(--rel-xs); }
  .times { display: grid; grid-template-columns: repeat(auto-fit, minmax(max(30%, calc(48px * var(--lk-a))), 1fr)); gap: var(--rel-xs); }
  .pick { flex: 1 1 calc(48px * var(--lk-a)); min-width: 48px; min-height: 48px; border: 0; border-radius: 3px; background: var(--t-surface); color: var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); box-shadow: var(--lk-lift); }
  .pick[aria-pressed="true"] { background: var(--t-text); color: var(--t-surface); }
  .pick.off { text-decoration: line-through; color: var(--t-line); background: var(--t-wash); box-shadow: none; cursor: not-allowed; }
  .day { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 0; }
  .day[aria-pressed="true"] .lk-meta { color: var(--t-surface); }
  .d { font: 500 calc(22px * var(--lk-a)) / 1 var(--lk-display); }
  .said { margin: 0; font-weight: 600; line-height: 1.45; }
  .said:empty { position: absolute; }
  .note { line-height: 1.45; }
  .foot { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px calc(28px + env(safe-area-inset-bottom, 0px)); background: var(--t-page); border-top: 1px solid var(--t-wash); }
</style>
