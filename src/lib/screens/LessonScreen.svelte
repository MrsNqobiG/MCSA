<svelte:options css="injected" />
<!-- R8: L2 Lesson in the approved look. Today's words, steps, "Try tonight", Back / next and every handler (v). -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import { STEPS } from '$lib/mockup/lesson-steps.js';
  let { v } = $props();
  const step = $derived(STEPS[v.lesson.id][v.lesson.at]); // L1112: its words come with this screen, not with the first visit
</script>

<div class="lk" data-screen-label="L2 Lesson" data-motion>
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><span class="lt">{v.lesson.title}</span><span class="lk-meta">{v.lesson.by}</span></div>
    <span class="lk-meta count">{v.lesson.counter}</span>
  </div>
  <div class="steps" aria-hidden="true">{#each v.lesson.marks as m}<i style:background={m}></i>{/each}</div>
  <div class="lk-scroll body" tabindex="0">
    <span class="lk-label">{step.kicker}</span>
    <div class="t" role="heading" aria-level="1">{step.title}</div>
    <p class="txt">{step.body}</p>
    <div role="status">{#if v.earned}<p class="lk-note" data-earned>+{v.earned.points} Man Power for {v.earned.did}. <a href="/profile/man-power">See it</a></p>{/if}</div>
    {#if step.tryIt}<div class="try"><span class="lk-label">Try tonight</span><p>{step.tryIt}</p></div>{/if}
  </div>
  <div class="foot">
    <button class="lk-btn ghost" data-action="lessonPrev" onclick={v.lessonPrev}>Back</button>
    <button class="lk-btn grow" data-action="lessonNext" onclick={v.lessonNext}>{v.lesson.nextLabel}</button>
  </div>
</div>

<style>
  .lk-titles { display: flex; flex-direction: column; }
  .lt { font-weight: 600; font-size: calc(15px * var(--lk-a)); }
  .count { white-space: nowrap; }
  .steps { display: flex; gap: var(--rel-2xs); padding: 12px 20px 0; }
  .steps i { flex: 1; height: 4px; border-radius: 2px; }
  .body { display: flex; flex-direction: column; gap: var(--rel-md); padding: 28px 24px calc(120px * var(--lk-a)); }
  .t { font: 500 calc(34px * var(--lk-a)) / 1.08 var(--lk-display); text-wrap: balance; color: var(--t-text); }
  .txt { font-size: calc(17px * var(--lk-a)); line-height: 1.6; text-wrap: pretty; }
  .try { padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 6px; }
  .try p { font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .foot { position: absolute; left: 0; right: 0; bottom: 0; display: flex; gap: var(--rel-xs); padding: 12px 20px calc(28px + env(safe-area-inset-bottom, 0px)); background: var(--t-page); border-top: 1px solid var(--t-wash); }
  .grow { flex: 1; }
</style>
