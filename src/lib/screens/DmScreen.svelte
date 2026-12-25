<!-- R7: A20 DM conversation in the approved look. Today's header, Report and Block, messages, the message box and every
     handler come from the same view model (v). The "If tonight is heavy" card is crisis wording: its words are unchanged,
     it stays marked data-plain (the phone's own fonts) and only its button grows to the 48px target. -->
<script>
  import { onMount } from 'svelte';
  import { earlyWords } from '$lib/early-words.js';
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import copy from '../../../config/copy-overrides.v0.json';
  const C = copy.additions;
  let { v } = $props();
  // G67: Send waits until it works, and words typed before the app started are kept (and seen like any others)
  const early = earlyWords('[data-screen-label="A20 DM conversation"] .compose input');
  let ready = $state(false);
  onMount(() => { if (early && early !== v.dmText) v.onDmText({ target: { value: early } }); ready = true; });
</script>

<div class="lk" data-screen-label="A20 DM conversation" data-motion>
  <header class="head">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <span class="ring" style:--ring={v.dmPerson.mood}><img src={v.dmPerson.av} alt="" width="40" height="40" /></span>
    <div class="who"><div class="nm" role="heading" aria-level="1">{v.dmPerson.name}</div><div class="lk-meta">Met in {v.dmPerson.metIn}</div></div>
    <!-- U3: Report and Block on their own full-width row, two equal buttons, always visible (never folded into a menu) -->
    <div class="acts">
      <button class="quiet" disabled={!ready} data-action="reportDm" onclick={v.reportDm}><Icon name="flag" size={18} />Report</button>
      <button class="quiet" disabled={!ready} data-action="blockDm" onclick={v.blockDm}><Icon name="shield" size={18} />{v.blockDmLabel}</button>
    </div>
    {#if v.dmInfoHref}<a class="lk-btn ghost sm info" href={v.dmInfoHref} data-dm-info>Conversation info</a>{/if}
  </header>
  <div class="lk-scroll msgs" tabindex="0">
    {#if v.dmMsgs.length === 0 && v.dmMsgsLoaded !== false}<p class="none" data-empty>{C.dmThreadEmpty.value}</p>{/if}
    {#each v.dmMsgs as m}
      <div class="row" style:flex-direction={m.dir}><div class="bub" style:background={m.bg} style:color={m.fg}>{m.text}</div></div>
    {/each}
    {#if v.dmDistress}
      <div data-plain="" class="heavy">
        <div>If tonight is heavy, there's someone to talk to. Only you can see this.</div>
        <button data-action="goCrisis" form="help-now" onclick={v.goCrisis}>Talk to someone</button>
      </div>
    {/if}
  </div>
  <div class="compose">
    <input value={v.dmText} oninput={v.onDmText} placeholder="Message" />
    <button class="lk-ibtn fill" disabled={!ready} data-action="sendDm" onclick={v.sendDm} aria-label={v.a11y.send}><Icon name="send" /></button>
  </div>
</div>

<style>
  .head { display: flex; align-items: center; flex-wrap: wrap; row-gap: 6px; gap: var(--rel-xs); padding: 52px 12px 10px 8px; background: var(--t-surface); box-shadow: var(--lk-lift); position: relative; z-index: 1; }
  .ring { width: 44px; height: 44px; flex: none; border-radius: 50%; padding: 2px; background: var(--ring); }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .who { flex: 1; min-width: 120px; }
  .nm { font: 500 calc(24px * var(--lk-a)) / 1.05 var(--lk-display); overflow-wrap: anywhere; }
  .acts { flex-basis: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: var(--rel-xs); padding: 4px 4px 0; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .info { flex-basis: 100%; }
  .msgs { display: flex; flex-direction: column; gap: var(--rel-sm); padding: 16px 16px calc(96px * var(--lk-a)); }
  /* U3: a conversation sits by the message box, as in every messenger; the space above stays empty, not the space below */
  .msgs > :first-child { margin-top: auto; }
  .none { align-self: center; max-width: 28ch; text-align: center; color: var(--t-muted); font-size: calc(15px * var(--lk-a)); line-height: 1.45; text-wrap: balance; }
  .row { display: flex; }
  .bub { max-width: 78%; padding: 11px 15px; border-radius: 18px; font-size: calc(15.5px * var(--lk-a)); line-height: 1.45; box-shadow: var(--lk-lift); overflow-wrap: anywhere; }
  .heavy { align-self: flex-end; max-width: 85%; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); box-shadow: inset 0 0 0 2px var(--t-text); font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .heavy button { margin-top: 10px; min-height: 48px; padding: 0 16px; border: 0; border-radius: 3px; background: var(--t-text); color: var(--t-surface); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .compose { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; gap: var(--rel-xs); padding: 10px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-surface); box-shadow: 0 -10px 30px -18px color-mix(in srgb, var(--w-copper-deep) 40%, transparent); }
  .compose input { flex: 1; min-width: 0; min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: inherit; font-size: calc(15px * var(--lk-a)); outline: none; }
  .compose input::placeholder { color: var(--t-line); }
  .compose input:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
</style>
