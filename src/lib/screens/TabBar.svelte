<!-- R6: the tab bar in the approved look, with today's five tabs, words, order and handlers (v.tabs). Above it, one quiet
     status line says what his phone mode means right now (19 Oct: the trade-off is always his to see). Help stays plain,
     high contrast and in the same place on every screen. Outline icons; the active tab alone is filled (7 Nov). -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import { look, mixed } from '$lib/look/mode.svelte.js';
  let { v } = $props();
  // Only what is true today (operator, 11 Nov: "True today + 'Coming'"); never a freshness or saving claim.
  const LINE = { best: 'Best experience · photos on', offline: 'Offline-ready · no photos', saver: 'Battery saver · no photos, no motion' };
</script>

<div class="tabbar">
  <p class="mode-line"><i class:quiet={look.mode === 'saver'} aria-hidden="true"></i>{mixed() ? 'Your mix · set by you' : LINE[look.mode]}</p>
  <nav class="tabs">
    {#each v.tabs as tb}
      <button class="tab" class:help={tb.isHelp} class:on={tb.fg === 'var(--t-text)' && !tb.isHelp} aria-current={tb.fg === 'var(--t-text)' && !tb.isHelp ? 'page' : undefined} data-action="tb.go" form={tb.isHelp ? 'help-now' : undefined} onclick={tb.go}>
        <span class="ic">
          {#if tb.isProfile}<span class="me" style:--ring={tb.ring}><img src={v.heroAv} alt="" width="26" height="26" /></span>{/if}
          {#if tb.isHelp}<span class="hb">HELP</span>{/if}
          {#if tb.isHome}<Icon name="house" filled={tb.fill !== 'none'} />{/if}
          {#if tb.isRooms}<Icon name="users" filled={tb.fill !== 'none'} />{/if}
          {#if tb.isDms}<Icon name="message" filled={tb.fill !== 'none'} />{/if}
        </span>
        <span class="lb">{tb.label}</span>
      </button>
    {/each}
  </nav>
</div>

<style>
  .tabbar { position: absolute; left: 0; right: 0; bottom: 0; /* stacking by DOM order only: over the screen, under the app panels and overlays (review) */ background: var(--t-surface); box-shadow: 0 -10px 30px -18px color-mix(in srgb, var(--w-copper-deep) 40%, transparent); }
  .mode-line { display: flex; align-items: center; gap: var(--rel-xs); margin: 0; padding: 6px 20px; border-bottom: 1px solid var(--t-wash); color: var(--t-muted); font-size: calc(12px * var(--access-text, 1)); line-height: 1.35; }
  .mode-line i { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--mood-strong); }
  .mode-line i.quiet { background: var(--t-line); }
  /* F314: HELP takes the room its word needs, at any text size; the others share the rest, and their words grow as far as they fit beside it */
  .tabbar { container-type: inline-size; }
  .tabs { display: flex; padding: 4px 4px calc(10px + env(safe-area-inset-bottom, 0px)); }
  .tab { position: relative; flex: 1; min-width: 0; min-height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 0; background: transparent; padding: 0; color: var(--t-line); cursor: pointer; font: 600 calc(11px * var(--access-text, 1)) / 1 "DM Sans", system-ui, sans-serif; -webkit-tap-highlight-color: transparent; }
  .tab.on { color: var(--t-text); background: var(--t-wash); border-radius: var(--lk-radius-btn); }
  .tab:not(.help) .lb { font-size: min(calc(11px * var(--access-text, 1)), 5cqi); }
  .tab.help { min-width: max-content; color: var(--t-text); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .ic { min-width: 28px; height: 28px; display: grid; place-items: center; }
  .me { width: 26px; height: 26px; border-radius: 50%; padding: 2px; background: var(--ring); }
  .me img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .hb { min-height: 22px; padding: 0 7px; display: flex; align-items: center; border: 1.75px solid currentColor; border-radius: 3px; font: 800 calc(10px * var(--access-text, 1)) / 1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: 0.08em; }
  .tab:focus-visible { outline: 3px solid var(--w-glow); outline-offset: -3px; }
</style>
