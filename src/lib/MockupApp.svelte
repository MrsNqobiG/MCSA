<script>
  // Host for the converted mock-up: instantiates the mock-up's own logic class and feeds
  // its view-model to the transpiled markup. Backend wiring is layered on in wire.js by
  // overriding handlers — the generated files are never edited.
  import { Component } from './mockup/logic.js';
  import Phone from './mockup/Phone.svelte';
  import { wire } from './mockup-runtime/wire.js';

  let { startScreen = 'landing', startOverlay = '', dmUnlocked = true, rallyTiming = 'tiered' } = $props();

  // boardMode:true = the design canvas's "no side panels" presentation
  const logic = wire(new Component({ startScreen, startOverlay, boardMode: true, dmUnlocked, rallyTiming }));
  let tick = $state(0);
  logic.onChange = () => tick++;
  const v = $derived.by(() => {
    tick; // re-derive whenever the logic calls setState
    return logic.renderVals();
  });
</script>

<noscript>
  <!-- JS-off safety net (CLAUDE.md §2): the mock-up's buttons need JS; this link never does -->
  <a class="nojs-help" href="/help">I need help now</a>
</noscript>

<div class="phone" data-screen={v.screenId}>
  <Phone {v} />
  {#if v.showHelpBadge}
    <!-- the design's own tab-bar HELP badge, for the seven screens that lack any help route -->
    <button class="help-badge" data-action="goHelp" onclick={v.goHelp} aria-label="Help — talk to someone now">
      <span>HELP</span>
    </button>
  {/if}
</div>

<style>
  .phone {
    position: relative;
    width: 100%;
    max-width: 480px;
    height: 100dvh;
    margin-inline: auto;
    overflow: hidden;
  }
  /* 48px touch target (§9) around the mock-up's 20px badge; sits in the empty status-bar zone */
  .help-badge {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 64px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    background: transparent;
    padding: 0;
    cursor: pointer;
  }
  .help-badge span {
    height: 20px;
    padding: 0 6px;
    border: 1.5px solid var(--ink);
    border-radius: 4px;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.1em;
    display: flex;
    align-items: center;
    color: var(--ink);
    background: var(--white);
  }
  .nojs-help {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    font-weight: 700;
    color: var(--ink);
    background: var(--white);
    border-bottom: 1.5px solid var(--ink);
  }
</style>
