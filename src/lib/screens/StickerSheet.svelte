<!-- R10: A6 Sticker picker (the overlay) in the approved look. Today's words, categories, recently used, the sticker grid
     and every handler (v). L1501: laid open (Pull up to the fire): the stickers are the one thing he picks up. Each sticker is a named tile (its label), never an icon alone. -->
<script>
  import '$lib/look/look.css';
  let { v } = $props();
</script>

<div class="lk veil" data-screen-label="A6 Sticker picker" data-motion>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="stk-title">
    <div class="top"><div class="lk-title" id="stk-title" role="heading" aria-level="1">Answer without words</div><button class="lk-btn ghost sm" data-action="closeOverlay" onclick={v.closeOverlay}>Close</button></div>
    <div class="tabs" role="group" aria-label="Sticker category">{#each v.stickerTabs as s}<button aria-pressed={s.bg === 'var(--t-text)'} data-action="s.pick" onclick={s.pick}>{s.label}</button>{/each}</div>
    {#if v.recentStickers?.length}
      <span class="lk-label">Recently used</span>
      <div class="recent">{#each v.recentStickers as r}<span>{r}</span>{/each}</div>
    {/if}
    <div class="grid">
      {#each v.stickers as s}<button class="stk" data-action="s.send" onclick={s.send}>{s.label}</button>{/each}
    </div>
    <p class="lk-meta foot">No search. Closed bank, drawn for South African men. A sticker is a full stop — nobody can react to it.</p>
  </div>
</div>

<style>
  .veil { justify-content: flex-end; background: color-mix(in srgb, var(--z-ink) 45%, transparent); }
  /* the sheet itself scrolls when his text is large, so no sticker is ever out of reach */
  .sheet { display: flex; flex-direction: column; gap: 14px; padding: 20px 22px 24px; border-radius: var(--lk-radius-card) var(--lk-radius-card) 0 0; background: var(--t-page); box-shadow: inset 0 1px 0 var(--lk-hair), 0 -20px 60px -20px color-mix(in srgb, var(--z-ink) 50%, transparent); max-height: 82%; overflow-y: auto; overscroll-behavior: contain; }
  .sheet > * { flex: none; }
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px var(--rel-sm); }
  .top .lk-title { flex: 1 1 min(100%, calc(150px * var(--lk-a))); font-size: min(calc(28px * var(--lk-a)), 11vw); line-height: 1.04; }
  .tabs { display: flex; flex-wrap: wrap; column-gap: 12px; border-block: 1px solid var(--lk-hair); }
  .tabs button { min-height: 48px; min-width: 48px; padding: 0; border: 0; background: none; color: var(--t-muted); font-weight: 600; font-size: calc(13.5px * var(--lk-a)); text-align: left; }
  /* picked: ink, bold and underlined, so it never rests on colour */
  .tabs button[aria-pressed="true"] { color: var(--t-text); font-weight: 700; text-decoration: underline; text-decoration-color: var(--w-ember-text); text-decoration-thickness: 2px; text-underline-offset: 7px; }
  /* plain words: these can't be pressed, so they no longer look like buttons */
  .recent { display: flex; flex-wrap: wrap; gap: 2px 18px; margin-top: -8px; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(128px * var(--lk-a))), 1fr)); gap: 10px; }
  .stk { min-height: 58px; padding: 6px 12px; display: flex; align-items: center; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); font: 500 calc(20px * var(--lk-a)) / 1.1 var(--lk-display); font-synthesis: none; text-align: left; text-wrap: balance; }
  .foot { line-height: 1.45; }
  @media (prefers-reduced-motion: no-preference) {
    :global(html:not([data-mode="saver"]):not([data-access-calm])) .stk { transition: transform 0.15s var(--w-ease-house); }
    :global(html:not([data-mode="saver"]):not([data-access-calm])) .stk:active { transform: translateY(1px) scale(0.97); }
  }
</style>
