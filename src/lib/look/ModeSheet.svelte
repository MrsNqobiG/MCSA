<!-- F44 (ST-01) Switch mode: what changes. Shown on every switch, before it happens (operator 19 Oct: "the trade-off shown on every
     switch"). Not modal: Help stays in reach above it. Escape, or his own mode's button, closes it. ⟦COPY-UNREVIEWED⟧ -->
<script>
  import { MODES } from '../phone-mode.js';
  import { look, mixed, chooseMode } from './mode.svelte.js';
  /** @type {{ to: import('../phone-mode.js').ModeId, done: (said: string, moved?: boolean) => void }} */
  let { to, done } = $props();
  const m = $derived(MODES.find((x) => x.id === to)), now = $derived(MODES.find((x) => x.id === look.mode));
  /** @type {HTMLElement | undefined} */
  let head = $state();
  $effect(() => { void to; head?.focus(); });
  /** he moved on to something else on the page: the sheet must not lie over it. @param {FocusEvent & { currentTarget: HTMLElement }} e */
  const left = (e) => { if (e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) done('', true); };
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') done(''); }} />
<section class="mode-sheet" aria-labelledby="mode-sheet-h" data-screen-code="ST-01" onfocusout={left}>
  <h2 id="mode-sheet-h" tabindex="-1" bind:this={head}>Switch to {m?.name}?</h2>
  <p><b>You'll get:</b> {m?.gets}</p>
  <p><b>You'll trade off:</b> {m?.tradeOff}</p>
  {#if mixed()}<p>Your own changes to {now?.name} go.</p>{/if}
  <p>Help always works, in every mode.</p>
  <button type="button" class="lk-btn wide" data-action="mode.switch" onclick={() => done(chooseMode(to))}>Switch</button>
  <button type="button" class="lk-btn wide ghost" data-action="mode.keep" onclick={() => done('')}>Keep {mixed() ? 'my mix' : now?.name}</button>
</section>

<style>
  .mode-sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; max-width: 440px; margin: 0 auto; padding: 18px 18px calc(18px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: 10px; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); box-shadow: 0 0 0 1px var(--lk-hair), var(--lk-lift-hi); max-height: calc(100dvh - 90px); overflow-y: auto; box-sizing: border-box; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.1 var(--lk-display); color: inherit; letter-spacing: normal; text-transform: none; }
  h2:focus { outline: none; }
  p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
</style>
