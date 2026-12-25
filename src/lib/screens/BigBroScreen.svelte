<svelte:options css="injected" />
<!-- R8: A25 My grootman in the approved look. Today's words (still the design's demo state; the grootman screens remain a
     §12.6 design stop for anything new), the Reply handler and the call marks (v). Nothing added. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A25 My grootman" data-motion>
  <div class="lk-bar back"><button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button></div>
  <div class="lk-scroll" tabindex="0">
    <div class="me">
      <img class="big" src="/avatars/a9.png" alt="" width="104" height="104" />
      <div class="lk-title" role="heading" aria-level="1">James</div>
      <p class="lk-meta">Soweto · 14 years sober · father of three</p>
      <p class="intro">James has been where you are. He's not a counsellor. He's a grootman who made it through and stayed.</p>
    </div>
    <div class="lk-card lk-pad last">
      <span class="lk-meta">Last from James · Tuesday</span>
      <p class="quote">"Saw you checked in heavy on Monday. No need to explain. Thursday still good? I'll call at 7."</p>
      <div class="btns"><button class="lk-btn sm" data-action="goDmJames" onclick={v.goDmJames}>Reply</button><button class="lk-btn sm ghost">Thursday works</button></div>
    </div>
    <div class="lk-card lk-pad facts">
      <div><span class="lk-meta">Together since</span><b>June</b></div>
      <div><span class="lk-meta">Calls</span><span class="calls" aria-hidden="true">{#each v.callMarks as c}<i style:background={c.color}></i>{/each}</span></div>
    </div>
    <p class="lk-note">James is supervised by the mentor team. If it's ever not working, ask for someone else — no explanation needed.</p>
  </div>
</div>

<style>
  .me { display: flex; flex-direction: column; align-items: center; gap: var(--rel-xs); padding: 4px 24px 18px; text-align: center; }
  .big { width: 104px; height: 104px; border-radius: 50%; box-shadow: var(--lk-lift-hi); margin-bottom: 8px; }
  .intro { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; margin-top: 6px; text-wrap: pretty; }
  .last { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .quote { font: 500 calc(21px * var(--lk-a)) / 1.3 var(--lk-display); text-wrap: pretty; }
  .btns { display: flex; flex-wrap: wrap; gap: var(--rel-xs); margin-top: 6px; }
  .facts { display: grid; grid-template-columns: 1fr 1fr; gap: var(--rel-md); margin-top: 12px; }
  .facts div { display: flex; flex-direction: column; gap: 4px; }
  .facts b { font: 500 calc(24px * var(--lk-a)) / 1 var(--lk-display); }
  .calls { display: flex; gap: 6px; margin-top: 6px; }
  .calls i { width: 12px; height: 12px; border-radius: 50%; }
</style>
