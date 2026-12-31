<svelte:options css="injected" />
<!-- R11: E3 Verification status wall (pro3) in the approved look. ALREADY REAL: v.e3Status is the real status line (derived
     from /api/expert/status — unsubmitted / under review / verified / declined), the steps are worked out in pro-joining.js (F330), and
     v.goExpert only opens the real claim view when verified (else back to this wall). Look only — words/handlers/order kept.
     Expert surface: plain copy. Guarded by the SCREEN SEAM drift check (goExpert, goHome) and look-modes axe. -->
<script>
  import '$lib/look/look.css';
  import ProStop from '$lib/ProStop.svelte';
  import { proStop, proSteps } from '$lib/pro-joining.js';
  let { v } = $props();
  const stop = $derived(proStop(v.join, 'pro3')); // F330
  const at = $derived(v.join?.x ? proSteps(v.join.x) : { head: '', steps: [] });
</script>

<div class="lk" data-screen-label="E3 Verification status">
  {#if stop}<ProStop {v} {stop} title="Verification status" />{:else}
  <div class="lk-scroll body" tabindex="0">
    <div class="head"><div class="lk-title" role="heading" aria-level="1">{at.head}</div><p class="lk-sub">{v.e3Status}</p></div>
    <div class="lk-card lk-pad steps">
      {#each at.steps as vs}
        <div class="step">
          <div class="rail"><span class="dot" style:background={vs.dot} style:border-color={vs.ring}></span><span class="line" style:height={vs.lineH} style:background={vs.lineC}></span></div>
          <div class="tx"><div class="t" style:color={vs.fg}>{vs.title}</div><div class="s">{vs.sub}</div></div>
        </div>
      {/each}
    </div>
    <p><a class="check" href="/expert/check">What the person checking you said, and what you can do</a></p>
    <p class="lk-meta note">Verified experts appear with an outlined badge, never a colour. Your name and registration stay off the profile until you say yes and a person has checked them.</p>
  </div>
  <div class="foot">
    <button class="lk-btn wide" data-action="goExpert" onclick={v.goExpert}>Preview the expert view</button>
    <button class="ghost" data-action="goHome" onclick={v.goHome}>Read the rooms for now</button>
  </div>
  {/if}
</div>

<style>
  .body { display: flex; flex-direction: column; gap: 18px; padding: 52px 20px calc(140px * var(--lk-a)); }
  .head { display: flex; flex-direction: column; gap: 6px; }
  .steps { display: flex; flex-direction: column; gap: 0; }
  .step { display: flex; gap: var(--rel-md); align-items: flex-start; }
  .rail { display: flex; flex-direction: column; align-items: center; }
  .dot { width: 14px; height: 14px; border-radius: 50%; border: 2px solid; flex: none; }
  .line { width: 2px; }
  .tx { padding-bottom: 16px; margin-top: -3px; }
  .t { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .s { color: var(--t-muted); font-size: calc(13px * var(--lk-a)); }
  .check { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .note { line-height: 1.45; }
  .foot { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: 8px; padding: 12px 20px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-page); border-top: 1px solid var(--t-wash); }
  .ghost { min-height: 48px; border: 0; background: transparent; color: var(--t-muted); font-weight: 600; font-size: calc(15px * var(--lk-a)); }
</style>
