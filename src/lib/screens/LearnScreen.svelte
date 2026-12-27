<svelte:options css="injected" />
<!-- R6: L1 Learn in the approved look (the "Better Man" design in the design pass is built from these same tracks).
     Today's words, tracks, progress and handlers from the same view model (v). Best experience: a dusk header photograph.
     Since 25 Dec (G91, docs/design/fire-2026-12-25): the first track large, the rest open rows, in the order they had. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
</script>

<div class="lk lk-open" data-screen-label="L1 Learn" data-motion>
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
    {#each v.tracks as tr, i}
      <button class="track" class:first={i === 0} data-action="tr.open" onclick={tr.open}>
        <span class="who"><img class="lk-av" src={tr.av} alt="" width="48" height="48" /><span><span class="tt">{tr.title}</span><span class="lk-meta">{tr.by}</span></span></span>
        <span class="blurb">{tr.blurb}</span>
        <span class="prog"><span class="marks" aria-hidden="true">{#each tr.marks as m}<i style:background={m}></i>{/each}</span><span class="lk-meta">{tr.progress}</span><span class="cta">{tr.cta} ›</span></span>
      </button>
    {/each}
    <p class="lk-note">Each track is reviewed by a second expert before it goes live. Finishing one unlocks nothing — it's just yours.</p>
  </div>
</div>

<style>
  .scene { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; gap: var(--rel-sm); min-height: 168px; padding: 56px var(--lk-m) 22px; background: var(--t-page); }
  .scene.lk-dark-zone { min-height: 268px; }
  .backbtn { position: absolute; top: 52px; left: 10px; }
  .scene.lk-dark-zone .backbtn { color: var(--z-paper); }
  .scene .lk-on-photo:not(.backbtn) { margin-top: 44px; }
  .track { display: flex; flex-direction: column; gap: var(--rel-sm); width: 100%; padding: 22px var(--lk-m); border: 0; border-bottom: 1px solid var(--lk-hair); background: transparent; color: var(--t-text); text-align: left; }
  .track:active { background: var(--t-wash); }
  .first { gap: var(--rel-md); padding-block: 30px 32px; }
  .first .tt { font-size: calc(40px * var(--lk-a)); line-height: 1; margin-bottom: 6px; }
  .first .blurb { font-size: calc(17.5px * var(--lk-a)); }
  .first .marks i { width: 34px; }
  .track:not(.first) .cta { padding: 0; background: transparent; color: var(--w-ember-text); }
  .who { display: flex; align-items: center; gap: var(--rel-sm); }
  .who > span { display: flex; flex-direction: column; min-width: 0; }
  .tt { font: 500 calc(25px * var(--lk-a)) / 1.08 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; }
  .blurb { color: var(--t-text); font-size: calc(14.5px * var(--lk-a)); line-height: 1.5; text-wrap: pretty; }
  .prog { display: flex; align-items: center; gap: var(--rel-sm); flex-wrap: wrap; }
  .marks { display: flex; gap: var(--rel-3xs); }
  .marks i { width: 22px; height: 6px; border-radius: 3px; }
  .cta { margin-left: auto; min-height: 44px; display: inline-flex; align-items: center; padding: 0 14px; border-radius: 3px; background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(11.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; }
</style>
