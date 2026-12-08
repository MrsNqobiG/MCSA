<!-- R10: A6 Sticker picker (the overlay) in the approved look. Today's words, categories, recently used, the sticker grid
     and every handler (v). Each sticker is a named tile (its label), never an icon alone. -->
<script>
  import '$lib/look/look.css';
  let { v } = $props();
</script>

<div class="lk veil" data-screen-label="A6 Sticker picker" data-motion>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="stk-title">
    <span class="grab" aria-hidden="true"></span>
    <div class="top"><div class="lk-title" id="stk-title" role="heading" aria-level="1">Answer without words</div><button class="lk-btn ghost sm" data-action="closeOverlay" onclick={v.closeOverlay}>Close</button></div>
    <div class="lk-seg tabs" role="group" aria-label="Sticker category">{#each v.stickerTabs as s}<button aria-pressed={s.bg === 'var(--t-text)'} data-action="s.pick" onclick={s.pick}>{s.label}</button>{/each}</div>
    {#if v.recentStickers?.length}
      <span class="lk-label">Recently used</span>
      <div class="recent">{#each v.recentStickers as r}<span class="chip">{r}</span>{/each}</div>
    {/if}
    <div class="grid" tabindex="0">
      {#each v.stickers as s}<button class="stk" data-action="s.send" onclick={s.send}>{s.label}</button>{/each}
    </div>
    <p class="lk-meta foot">No search. Closed bank, drawn for South African men. A sticker is a full stop — nobody can react to it.</p>
  </div>
</div>

<style>
  .veil { justify-content: flex-end; background: color-mix(in srgb, var(--z-ink) 45%, transparent); }
  .sheet { display: flex; flex-direction: column; gap: 12px; padding: 12px 18px 28px; border-radius: 28px 28px 0 0; background: var(--t-surface); box-shadow: 0 -20px 60px -20px color-mix(in srgb, var(--z-ink) 50%, transparent); max-height: 82%; }
  .grab { width: 40px; height: 4px; border-radius: 2px; background: var(--t-wash); margin: 0 auto 2px; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: var(--rel-sm); }
  .tabs { overflow-x: auto; scrollbar-width: none; flex-wrap: nowrap; }
  .tabs button { font-family: 'DM Sans', system-ui, sans-serif; letter-spacing: 0; font-weight: 600; font-size: calc(13px * var(--lk-a)); padding: 0 14px; white-space: nowrap; }
  .recent { display: flex; flex-wrap: wrap; gap: var(--rel-2xs); }
  .chip { min-height: 44px; padding: 0 12px; display: inline-flex; align-items: center; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(13px * var(--lk-a)); }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; overflow-y: auto; padding-bottom: 4px; }
  .stk { min-height: 60px; padding: 0 14px; display: flex; align-items: center; border: 0; border-radius: var(--lk-radius-card); background: var(--t-wash); color: var(--t-text); font-weight: 600; font-size: calc(14px * var(--lk-a)); text-align: left; }
  .foot { line-height: 1.45; }
</style>
