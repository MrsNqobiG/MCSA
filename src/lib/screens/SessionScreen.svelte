<svelte:options css="injected" />
<!-- U6b: E5 Session thread in the approved look. Today's words and handlers (v): back, the private note, the session
     messages, the supervision line, the message box (placeholder "Write to Zakes") and the Start and send buttons, which
     have no handler in the design (On the fire: a demo thread). Only the look is new. -->
<script>
  import '$lib/look/look.css';
  import ProStop from '$lib/ProStop.svelte';
  import { proStop } from '$lib/pro-joining.js';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  const stop = $derived(proStop(v.join, 'session')); // F330
</script>

<div class="lk" data-screen-label="E5 Session thread">
  {#if stop}<ProStop {v} {stop} title="Session" />{:else}
  <header class="head">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <img class="lk-av" src="/avatars/a5.png" alt="" width="40" height="40" />
    <div class="who"><div class="nm" role="heading" aria-level="1">Zakes</div><div class="lk-meta">Session 2 of 4 · today, 18:00</div></div>
    <button class="lk-btn sm ghost">Start</button>
  </header>
  <div class="lk-scroll msgs" tabindex="0">
    <div class="note">
      <div class="lk-label">Private note · only you</div>
      <p>Sleep improving. Son mentioned again. Agreed to try the 23:00 rule. Watch for the anniversary in October.</p>
    </div>
    {#each v.sessionMsgs as m}
      <div class="row" style:flex-direction={m.dir}><div class="bub" style:background={m.bg} style:color={m.fg}>{m.text}</div></div>
    {/each}
    <p class="sup"><span aria-hidden="true"><Icon name="info" size={18} /></span><span>Supervision: flag this thread if you need a second opinion. Your supervisor sees only what you flag.</span></p>
  </div>
  <div class="compose">
    <input placeholder="Write to Zakes" />
    <button class="lk-ibtn fill" aria-label={v.a11y.send}><Icon name="send" /></button>
  </div>
  {/if}
</div>

<style>
  .head { display: flex; align-items: center; gap: var(--rel-xs); padding: 52px 16px 12px 8px; background: var(--t-surface); box-shadow: var(--lk-lift); position: relative; z-index: 1; }
  .head .lk-av { width: 40px; height: 40px; flex: none; }
  .who { flex: 1; min-width: 0; }
  .nm { font: 500 calc(24px * var(--lk-a)) / 1.05 var(--lk-display); }
  .msgs { display: flex; flex-direction: column; gap: var(--rel-sm); padding: 16px 16px calc(96px * var(--lk-a)); }
  .note { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .note p { margin-top: 6px; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .row { display: flex; }
  .bub { max-width: 78%; padding: 11px 15px; border-radius: 18px; font-size: calc(15.5px * var(--lk-a)); line-height: 1.45; box-shadow: var(--lk-lift); overflow-wrap: anywhere; }
  .sup { display: flex; gap: 10px; align-items: flex-start; margin-top: 4px; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .sup span:first-child { flex: none; margin-top: 1px; color: var(--w-ember-text); }
  .compose { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; gap: var(--rel-xs); padding: 10px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-surface); box-shadow: 0 -10px 30px -18px color-mix(in srgb, var(--w-copper-deep) 40%, transparent); }
  .compose input { flex: 1; min-width: 0; min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: inherit; font-size: calc(15px * var(--lk-a)); outline: none; }
  .compose input::placeholder { color: var(--t-line); }
  .compose input:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
</style>
