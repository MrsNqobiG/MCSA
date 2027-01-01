<svelte:options css="injected" />
<!-- R11: E2 Verify credentials (pro2) in the approved look. ALREADY REAL: v.verifDocs each opens the host file picker
     (d.toggle), v.e2Retention is the real retention line, v.goPro3 submits only when all three are attached (v.pro2Bg/Fg
     carry that gated state). Look only — every data-action/word/order kept. Expert surface: plain copy. Guarded by the
     SCREEN SEAM drift check (back, d.toggle, goPro3) and look-modes axe. -->
<script>
  import '$lib/look/look.css';
  import ProStop from '$lib/ProStop.svelte';
  import { proStop } from '$lib/pro-joining.js';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
  const stop = $derived(proStop(v.join, 'pro2')); // F330
  const attached = (/** @type {{ border?: string }} */ d) => d.border === 'var(--t-text)';
</script>

<div class="lk" data-screen-label="E2 Verify credentials">
  {#if stop}<ProStop {v} {stop} title="Verify your credentials" />{:else}
  <div class="lk-bar back"><button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button></div>
  <div class="lk-scroll body" tabindex="0">
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Verify your credentials</div><p class="lk-sub">{v.e2Retention}</p></div>
    <div class="docs">
      {#each v.verifDocs as d}
        <button class="doc" class:on={attached(d)} aria-pressed={attached(d)} data-action="d.toggle" onclick={d.toggle}>
          <span class="ic" aria-hidden="true"><Icon name="badge" size={20} /></span>
          <span class="tx"><b>{d.title}</b><small>{d.sub}</small></span>
          <span class="state" style:color={d.stateFg}>{d.state}</span>
        </button>
      {/each}
    </div>
    <p class="lk-meta note">Only the verification team sees these. Nothing here ever reaches a room.</p>
  </div>
  <div class="foot"><p class="said" role="alert" data-pro-line>{v.proLine ?? ''}</p><button class="lk-btn wide" style:background={v.pro2Bg} style:color={v.pro2Fg} data-action="goPro3" onclick={v.goPro3}>Submit for review</button></div>
  {/if}
</div>

<style>
  .body { display: flex; flex-direction: column; gap: 18px; padding: 4px 20px calc(120px * var(--lk-a)); }
  .head { display: flex; flex-direction: column; gap: 6px; }
  .docs { display: flex; flex-direction: column; gap: var(--rel-sm); }
  .doc { display: flex; align-items: center; gap: var(--rel-md); padding: 14px 16px; border: 1.5px solid transparent; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-align: left; }
  .doc.on { border-color: var(--t-text); box-shadow: none; }
  .ic { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border-radius: 3px; border: 1.5px solid var(--t-line); }
  .tx { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .tx b { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .tx small { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .state { font-weight: 700; font-size: calc(13px * var(--lk-a)); flex: none; }
  .note { line-height: 1.45; }
  .said { margin: 0 0 10px; font-size: calc(15px * var(--lk-a)); line-height: 1.4; }
  .said:empty { margin: 0; }
  .foot { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px calc(28px + env(safe-area-inset-bottom, 0px)); background: var(--t-page); border-top: 1px solid var(--t-wash); }
</style>
