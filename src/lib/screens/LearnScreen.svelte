<svelte:options css="injected" />
<!-- R6: L1 Learn in the approved look (the "Better Man" design in the design pass is built from these same tracks).
     Today's words, tracks, progress and handlers from the same view model (v). Best experience: a dusk header photograph. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="L1 Learn" data-motion>
  <div class="lk-scroll" tabindex="0">
    <header class="scene" class:lk-dark-zone={photos()}>
      <Photo slot="learn-head" w={720} h={520} eager />
      <button class="lk-ibtn flat lk-on-photo backbtn" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
      <div class="lk-on-photo">
        <div class="lk-title" role="heading" aria-level="1">Learn</div>
        <p class="lk-sub">Written by verified experts. Three minutes. No tests, no scores.</p>
      </div>
    </header>
    <div role="status">{#if v.earned}<p class="lk-note" data-earned>+{v.earned.points} Man Power for {v.earned.did}. <a href="/profile/man-power">See it</a></p>{/if}</div>
    {#each v.tracks as tr}
      <button class="lk-card track" data-action="tr.open" onclick={tr.open}>
        <span class="who"><img class="lk-av" src={tr.av} alt="" width="42" height="42" /><span><span class="tt">{tr.title}</span><span class="lk-meta">{tr.by}</span></span></span>
        <span class="blurb">{tr.blurb}</span>
        <span class="prog"><span class="marks" aria-hidden="true">{#each tr.marks as m}<i style:background={m}></i>{/each}</span><span class="lk-meta">{tr.progress}</span><span class="cta">{tr.cta} ›</span></span>
      </button>
    {/each}
    <p class="lk-note">Each track is reviewed by a second expert before it goes live. Finishing one unlocks nothing — it's just yours.</p>
  </div>
</div>

<style>
  .scene { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; gap: var(--rel-sm); min-height: 168px; padding: 56px 20px 22px; margin-bottom: 16px; background: var(--t-page); }
  .scene.lk-dark-zone { min-height: 268px; }
  .backbtn { position: absolute; top: 52px; left: 10px; }
  .scene.lk-dark-zone .backbtn { color: var(--z-paper); }
  .scene .lk-on-photo:not(.backbtn) { margin-top: 44px; }
  .track { display: flex; flex-direction: column; gap: var(--rel-sm); width: calc(100% - 32px); padding: 18px; border: 0; margin-top: 12px; }
  .who { display: flex; align-items: center; gap: var(--rel-sm); }
  .who > span { display: flex; flex-direction: column; min-width: 0; }
  .tt { font: 500 calc(23px * var(--lk-a)) / 1.08 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; }
  .blurb { color: var(--t-text); font-size: calc(14.5px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; }
  .prog { display: flex; align-items: center; gap: var(--rel-sm); flex-wrap: wrap; }
  .marks { display: flex; gap: var(--rel-3xs); }
  .marks i { width: 22px; height: 6px; border-radius: 3px; }
  .cta { margin-left: auto; min-height: 44px; display: inline-flex; align-items: center; padding: 0 14px; border-radius: 3px; background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(11.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; }
</style>
