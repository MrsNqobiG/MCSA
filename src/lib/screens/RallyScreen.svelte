<svelte:options css="injected" />
<!-- R9: A12 Rally moment in the approved look. Today's words, the rallied post, the Solidarity cluster, the words thread,
     the comment box and every handler (v). A badge is a word, never a colour alone. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  let { v } = $props();
</script>

<div class="lk" data-screen-label="A12 Rally moment">
  <header class="head">
    <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
    <div class="titles"><div class="lk-title" role="heading" aria-level="1">Majita rally</div><p class="lk-meta">{v.rallyTimingLabel}</p><p class="lk-meta">{v.rallyOrigin}</p></div>
  </header>
  <div class="lk-scroll body" tabindex="0">
    {#if v.rallyPost}
    <div class="who">
      <span class="ring" style:--ring={v.rallyPost.mood}><img src={v.rallyPost.av} alt="" width="44" height="44" /></span>
      <div><div class="nm">{v.rallyPost.name}</div><div class="lk-meta">{v.rallyPost.room} · {v.rallyPost.time}</div></div>
    </div>
    <p class="post">{v.rallyPost.text}</p>
    <div class="lk-card lk-pad back-him">
      <span class="faces">{#each v.rallyCluster as a}<img src={a} alt="" width="26" height="26" />{/each}</span>
      <div class="bh"><span class="lk-meta">{v.rallyPost.solN === null ? 'Majita have his back.' : `${v.rallyPost.solN} majita have his back.`}</span>
        <button class="lk-btn sm" class:ghost={v.rallyPost.solBorder !== 'var(--t-text)'} data-action="rallyPost.solidarity" onclick={v.rallyPost.solidarity}>Solidarity</button></div>
    </div>
    <div class="lk-sec"><h2>Words</h2></div>
    {/if}
    <!-- F261: a real rally that is not here yet, or can't be shown -->
    {#if v.rallyWaits}<p class="lk-meta" role="status">{v.rallyWaits}</p>{#if v.rallyAgain}<button class="lk-btn ghost wide" data-action="rallyAgain" onclick={v.rallyAgain}>Try again</button>{/if}{/if}
    <div class="words">
      {#each v.rallyComments as c}
        <div class="cmt">
          <span class="cring" style:--ring={c.mood}><img src={c.av} alt="" width="36" height="36" /></span>
          <div class="cbody">
            <div class="cmeta"><span class="cn">{c.name}</span>
              {#if c.badge}<span class="badge">{c.badge}</span>{/if}
              {#if c.pending}<span class="pending">In review</span>{/if}</div>
            <div class="ctext">{c.text}</div>
          </div>
        </div>
      {/each}
    </div>
  </div>
  {#if !v.rallyWaits}<div class="compose">
    {#key v.rallyPost.id}<HeavyOffer text={v.comment} verb="send" />{/key}
    <input value={v.comment} oninput={v.onComment} placeholder="Say something to him, bra" />
    <button class="lk-ibtn fill" data-action="sendComment" onclick={v.sendComment} aria-label={v.a11y.send}><Icon name="send" /></button>
  </div>{/if}
</div>

<style>
  .head { display: flex; align-items: flex-start; gap: var(--rel-xs); padding: 52px 12px 12px 8px; background: var(--t-surface); box-shadow: var(--lk-lift); position: relative; z-index: 1; }
  .titles { min-width: 0; padding-top: 8px; }
  .body { display: flex; flex-direction: column; padding: 16px 16px calc(96px * var(--lk-a)); }
  .who { display: flex; align-items: center; gap: var(--rel-sm); }
  .who > div { min-width: 0; } /* the name/meta column shrinks and wraps next to the avatar, so it never overflows 320px under the 1.4.12 text-spacing override */
  .ring { width: 44px; height: 44px; flex: none; border-radius: 50%; padding: 2px; background: var(--ring); }
  .ring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .nm { font-weight: 700; color: var(--t-text); font-size: calc(15.5px * var(--lk-a)); }
  .post { margin: 12px 0 14px; font: 500 calc(21px * var(--lk-a)) / 1.35 var(--lk-display); color: var(--t-text); text-wrap: pretty; }
  .back-him { display: flex; flex-wrap: wrap; align-items: center; gap: var(--rel-sm) var(--rel-md); margin: 0; }
  /* when the solidarity-cluster faces and the Solidarity button cannot share a line (e.g. the WCAG 1.4.12 text-spacing
     override at 320px), the button row wraps below the faces at full width instead of overflowing the card */
  .faces { display: inline-flex; flex: none; max-width: 42%; overflow: hidden; } /* the decorative solidarity cluster never eats the row — extra overlapping faces clip, leaving room for the meta and Solidarity button (the count is in the words beside it) */
  .faces img { width: 26px; height: 26px; border-radius: 50%; box-shadow: 0 0 0 2px var(--t-surface); }
  .faces img + img { margin-left: -7px; }
  .bh { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: space-between; gap: var(--rel-sm); flex-wrap: wrap; }
  .words { display: flex; flex-direction: column; gap: var(--rel-sm); }
  .cmt { display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 0 var(--rel-sm); }
  .cring { width: 36px; height: 36px; border-radius: 50%; padding: 2px; background: var(--ring); }
  .cring img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .cmeta { display: flex; align-items: center; flex-wrap: wrap; gap: var(--rel-xs); min-height: 32px; }
  .cn { font-weight: 700; color: var(--t-text); font-size: calc(14.5px * var(--lk-a)); }
  .badge { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); background: var(--t-wash); padding: 4px 6px; border-radius: 3px; }
  .pending { margin-left: auto; color: var(--t-muted); font-size: calc(11.5px * var(--lk-a)); }
  .ctext { margin-top: 2px; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); overflow-wrap: anywhere; }
  .compose { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; gap: var(--rel-xs); padding: 10px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--t-surface); box-shadow: 0 -10px 30px -18px color-mix(in srgb, var(--w-copper-deep) 40%, transparent); }
  /* F165: the help offer sits above the box, and the thread can still scroll clear of it */
  .compose:has(:global(.heavy-offer)) { flex-wrap: wrap; }
  .compose > :global(.heavy-offer) { flex: 0 0 100%; box-sizing: border-box; }
  .lk:has(:global(.heavy-offer)) .body { padding-bottom: calc(260px * var(--lk-a)); }
  .compose input { flex: 1; min-width: 0; min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: inherit; font-size: calc(15px * var(--lk-a)); outline: none; }
  .compose input::placeholder { color: var(--t-line); }
  .compose input:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
</style>
