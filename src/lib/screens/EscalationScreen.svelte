<svelte:options css="injected" />
<!-- U6b: D3 Escalation in the approved look. Today's words, the three paths (ep.pick), the trail and the Record decision
     button (no handler in the design: On the fire) come from the same view model (v). Only the look is new. The chosen
     path shows by a thicker border AND aria-pressed, never colour alone. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="D3 Escalation">
  <div class="lk-bar back">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Escalation</div><p class="lk-sub">Case 2026-0914 · opened 12 minutes ago</p></div>
  </div>
  <div class="lk-scroll list" tabindex="0">
    <section class="lk-card lk-pad grp">
      <div class="lk-label">What was reported</div>
      <p class="quote">"Men like you are why she left." — reply under a post about custody.</p>
      <p class="lk-meta">Relationships · reported by two men · author has one prior removal</p>
    </section>
    <section class="lk-card lk-pad grp">
      <div class="lk-label">Where it goes</div>
      {#each v.escalationPaths as ep}
        <button class="path" class:on={ep.border === 'var(--t-text)'} aria-pressed={ep.border === 'var(--t-text)'} data-action="ep.pick" onclick={ep.pick}>
          <b>{ep.title}</b><span class="lk-meta">{ep.sub}</span>
        </button>
      {/each}
    </section>
    <section class="lk-card lk-pad grp">
      <div class="lk-label">Trail</div>
      {#each v.escalationTrail as et}
        <div class="trail"><span class="t">{et.time}</span><span>{et.text}</span></div>
      {/each}
    </section>
    <div class="foot">
      <button class="lk-btn wide">Record decision</button>
      <p class="lk-meta">Every decision is written down with your name on it, and the man affected is told what was decided and why.</p>
    </div>
  </div>
</div>

<style>
  .list { display: flex; flex-direction: column; gap: 12px; padding-top: 12px; }
  .list .lk-card + .lk-card { margin-top: 0; }
  .grp { display: flex; flex-direction: column; gap: var(--rel-sm); }
  .quote { font: 500 calc(20px * var(--lk-a)) / 1.3 var(--lk-display); }
  .path { display: flex; flex-direction: column; gap: 3px; min-height: 48px; padding: 12px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-page); color: var(--t-text); text-align: left; box-shadow: inset 0 0 0 1px var(--lk-hair); cursor: pointer; }
  .path b { font-size: calc(15px * var(--lk-a)); }
  .path.on { box-shadow: inset 0 0 0 2.5px var(--w-ember); background: var(--t-surface); }
  .trail { display: flex; gap: var(--rel-sm); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .trail .t { width: 52px; flex: none; color: var(--t-muted); font-variant-numeric: tabular-nums; }
  .foot { display: flex; flex-direction: column; gap: var(--rel-sm); margin: 4px 16px 0; }
  .foot .lk-meta { line-height: 1.45; }
</style>
