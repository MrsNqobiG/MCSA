<svelte:options css="injected" />
<!-- R11: E1 Professional onboarding (pro1) in the approved look. ALREADY REAL: v.professions / v.yearsOpts / v.proLangs
     (seg() selection, border === INK when picked), v.proReg + v.onProReg, and v.goPro2 are the generated screen's own
     handlers — look only, every data-action/word/order kept. Expert surface: plain copy, no kasi. Guarded by the SCREEN
     SEAM drift check (back, pf.pick, y.pick, pl.pick, goPro2, the registration placeholder) and look-modes axe. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import { tick } from 'svelte';
  import { MISS, SAVE } from '$lib/pro-joining.js';
  let { v } = $props();
  const on = (/** @type {{ border?: string }} */ x) => x.border === 'var(--t-text)';
  // F330: what is still missing, said by the field once he has pressed Continue; nothing opens until both are there
  let tried = $state(false);
  const noWho = $derived(tried && !v.professions.some(on)), noYears = $derived(tried && !v.yearsOpts.some(on));
  const save = $derived(/** @type {Record<string, string>} */ (SAVE)[v.join?.save ?? ''] ?? '');
  async function next() {
    tried = true; await tick();
    const first = noWho ? 'pro-who' : noYears ? 'pro-years' : '';
    if (first) document.getElementById(first)?.querySelector('button')?.focus(); else v.goPro2();
  }
</script>

<div class="lk" data-screen-label="E1 Professional onboarding">
  <div class="lk-bar back"><button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button></div>
  <div class="lk-scroll body" tabindex="0">
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Professional onboarding</div><p class="lk-sub">Tell us about your practice. A person reads this, not a model.</p></div>
    <div class="grp" id="pro-who" role="group" aria-labelledby="pro-who-l" aria-describedby={noWho ? 'pro-who-e' : undefined}><span class="lk-label" id="pro-who-l">Profession</span>
      {#if noWho}<p class="miss" id="pro-who-e" role="alert">{MISS.who}</p>{/if}
      <div class="chips">{#each v.professions as pf}<button class="chip" aria-pressed={on(pf)} data-action="pf.pick" onclick={pf.pick}>{pf.label}</button>{/each}</div></div>
    <div class="grp" id="pro-years" role="group" aria-labelledby="pro-years-l" aria-describedby={noYears ? 'pro-years-e' : undefined}><span class="lk-label" id="pro-years-l">Years of experience</span>
      {#if noYears}<p class="miss" id="pro-years-e" role="alert">{MISS.years}</p>{/if}
      <div class="lk-seg years">{#each v.yearsOpts as y}<button aria-pressed={on(y)} data-action="y.pick" onclick={y.pick}>{y.label}</button>{/each}</div></div>
    <div class="grp"><label class="lk-label" for="proReg">Registration number</label>
      <input id="proReg" class="in" value={v.proReg} oninput={v.onProReg} placeholder="e.g. HPCSA PS 0123456" /></div>
    <div class="grp"><span class="lk-label">Languages you work in</span>
      <div class="chips">{#each v.proLangs as pl}<button class="chip" aria-pressed={on(pl)} data-action="pl.pick" onclick={pl.pick}>{pl.label}</button>{/each}</div></div>
  </div>
  <div class="foot"><p class="miss" role="status">{save}</p><button class="lk-btn wide" data-action="goPro2" aria-disabled={v.join?.save === 'busy'} onclick={next}>Continue</button></div>
</div>

<style>
  .body { display: flex; flex-direction: column; gap: 22px; padding: 4px 20px calc(120px * var(--lk-a)); }
  .head { display: flex; flex-direction: column; gap: 6px; }
  .grp { display: flex; flex-direction: column; gap: 10px; }
  .miss { margin: 0; font-weight: 600; font-size: calc(14px * var(--lk-a)); line-height: 1.4; }
  .foot .miss:not(:empty) { margin-bottom: 10px; }
  .chips { display: flex; flex-wrap: wrap; gap: var(--rel-xs); }
  .chip { min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); box-shadow: var(--lk-lift); font-weight: 600; font-size: calc(14px * var(--lk-a)); white-space: nowrap; }
  .chip[aria-pressed="true"] { background: var(--t-text); color: var(--t-surface); box-shadow: none; }
  .years button { flex: 1; }
  .in { width: 100%; min-height: 50px; border-radius: var(--lk-radius-btn); border: 1.5px solid var(--t-wash); background: var(--t-surface); color: var(--t-text); padding: 0 14px; font-size: calc(15px * var(--lk-a)); outline: none; }
  .in:focus-visible { border-color: var(--t-text); }
  .foot { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px calc(28px + env(safe-area-inset-bottom, 0px)); background: var(--t-page); border-top: 1px solid var(--t-wash); }
</style>
