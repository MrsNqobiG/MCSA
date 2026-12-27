<!-- R10: A2 Informed consent (POPIA) in the approved look. CLASS A: the consent wording is unchanged — every literal
     string and every binding (v.popiaLead, v.popiaSections, v.popiaFooter, v.popiaChecks, v.popiaCta) is kept, and
     "Not now — just show me the help numbers" keeps its exact words and the goHelp handler (the help path never closes).
     Guarded by tests/unit/consent-words.test.ts. Look only. -->
<script>
  import { onMount } from 'svelte';
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  let { v } = $props();
  // G68: a tick or Agree tapped before the app has started was lost, so they wait. The help button below never does.
  let ready = $state(false);
  onMount(() => { ready = true; });
</script>

<div class="lk" data-screen-label="A2 Informed consent (POPIA)">
  <div class="head">
    <span class="lk-label">Informed consent · POPIA</span>
    <div class="lk-title" role="heading" aria-level="1">Before you come in, read this.</div>
    <p class="lead">{v.popiaLead}</p>
  </div>
  <div class="lk-scroll body" tabindex="0">
    {#each v.popiaSections as ps}
      <section class="lk-card lk-pad sec"><h2 class="st">{ps.title}</h2><p>{ps.body}</p></section>
    {/each}
    <p class="lk-meta foot">{v.popiaFooter}</p>
    <div class="checks">
      {#each v.popiaChecks as pc}
        <button class="chk" disabled={!ready} data-action="pc.toggle" onclick={pc.toggle} role="checkbox" aria-checked={pc.boxBg !== 'var(--t-surface)'}>
          <span class="box" class:on={pc.boxBg !== 'var(--t-surface)'} aria-hidden="true"><Icon name="check" size={16} /></span>
          <span class="cl">{pc.label}</span>
        </button>
      {/each}
    </div>
  </div>
  <div class="foota">
    <button class="lk-btn wide" class:inactive={!v.popiaOk} disabled={!ready} aria-disabled={!v.popiaOk} data-action="popiaContinue" onclick={v.popiaContinue}>{v.popiaCta}</button>
    <button class="help" data-action="goHelp" form="help-now" onclick={v.goHelp}>Not now — just show me the help numbers</button>
  </div>
</div>

<style>
  .head { padding: 52px 20px 16px; }
  .lead { margin-top: 10px; color: var(--t-sand, var(--t-text)); font-size: calc(16px * var(--lk-a)); line-height: 1.5; }
  .body { display: flex; flex-direction: column; gap: 10px; padding: 0 16px 16px; }
  .sec { display: flex; flex-direction: column; gap: 6px; }
  .st { font: 500 calc(20px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); }
  .sec p { font-size: calc(15px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
  .foot { padding: 4px 4px 0; line-height: 1.45; }
  .checks { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
  .chk { display: flex; align-items: flex-start; gap: var(--rel-sm); min-height: 48px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-align: left; }
  .box { width: 24px; height: 24px; flex: none; margin-top: 1px; display: grid; place-items: center; border-radius: 3px; box-shadow: inset 0 0 0 2px var(--t-line); color: transparent; }
  .box.on { background: var(--w-ember); box-shadow: none; color: var(--w-on-ember); }
  .cl { font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .foota { display: flex; flex-direction: column; gap: 10px; padding: 12px 20px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-page); border-top: 1px solid var(--lk-hair); }
  .help { min-height: 48px; display: inline-flex; align-items: center; justify-content: center; border: 0; background: transparent; color: var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  /* CLASS A (7 Nov "leave no doubt"): until all three consent boxes are ticked the CTA is visibly inactive — the greyed
     WASH/MUTED state the generated original showed via v.popiaBg/v.popiaFg — and never plays the press animation on a dead
     tap. The click gate (v.popiaContinue → if(popiaOk)) is unchanged; consent is still enforced. Guarded by
     tests/e2e/onboarding.spec.ts (aria-disabled until all three ticked, force-click stays on A2) and
     tests/unit/consent-words.test.ts + tests/unit/wire-screens.test.ts (the class:inactive binding and v.popiaOk). */
  .lk-btn.inactive { background: var(--t-wash); color: var(--t-muted); }
  .lk-btn.inactive:active { transform: none; }
</style>
