<svelte:options css="injected" />
<!-- R9: A12 Rally moment in the approved look. Today's words, the rallied post, the Solidarity cluster, the words thread,
     the comment box and every handler (v). A badge is a word, never a colour alone.
     G89, since 25 Dec (docs/design/fire-2026-12-25, "Check-in and rally"): the men who stand with him are drawn round his fire, and
     "Stand with him" is the same Solidarity, shown only once the server has saved it. "Step back" undoes it.
     New words: ⟦COPY-UNREVIEWED⟧ -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/Icon.svelte';
  import RallyLine from '$lib/look/RallyLine.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  let { v } = $props();
  // a real rally says who stands there; the design's sample one shows its sample men, under the demo banner
  const demoStood = $derived(v.rallyPost?.solBorder === 'var(--t-text)');
  const r = $derived(v.rally ?? { others: v.rallyCluster.slice(0, 5), stood: demoStood, own: false, stand: async () => { v.rallyPost.solidarity(); return true; } });
  let busy = $state(false), told = $state('');
  async function stand() {
    if (busy) return;
    const on = !r.stood; busy = true; told = '';
    const saved = await r.stand(on).catch(() => false);
    busy = false;
    told = saved ? (on ? "He's not standing alone." : '') : on ? 'That did not save, so you are not standing with him yet. Check your signal and try again.' : 'That did not save, so you are still standing with him. Check your signal and try again.';
  }
</script>

<div class="lk" data-screen-label="A12 Rally moment">
  <div class="lk-scroll body" tabindex="0">
    <div class="scene lk-dark-zone">
      <div class="top"><header class="head">
        <button class="lk-ibtn flat" data-action="back" onclick={v.back} aria-label={v.a11y.back}><Icon name="back" /></button>
        <div class="titles"><div class="lk-title" role="heading" aria-level="1">Majita rally</div><p class="lk-meta">{v.rallyTimingLabel}</p><p class="lk-meta">{v.rallyOrigin}</p></div>
      </header>
      {#if v.rallyPost}<RallyLine others={r.others} stood={r.stood} />{/if}</div>
      <!-- F261: a real rally that is not here yet, or can't be shown -->
      {#if v.rallyWaits}<div class="said"><p role="status">{v.rallyWaits}</p>{#if v.rallyAgain}<button class="lk-btn wide stand" data-action="rallyAgain" onclick={v.rallyAgain}>Try again</button>{/if}</div>{/if}
      {#if v.rallyPost}<div class="said">
        <p class="post">{v.rallyPost.text}</p>
        <p class="lk-meta"><b class="nm">{v.rallyPost.name}</b> · {v.rallyPost.room} · {v.rallyPost.time}</p>
        <p class="backs">{v.rallyPost.solN === null ? 'Majita have his back.' : `${v.rallyPost.solN} majita have his back.`}</p>
        {#if !r.own}<button class="lk-btn wide stand" class:stood={r.stood} data-action="rallyPost.solidarity" aria-busy={busy} onclick={stand}>{r.stood ? 'Step back' : 'Stand with him'}</button>{/if}
        <p class="told" role="status">{told}</p>
      </div>{/if}
    </div>
    {#if v.rallyPost}<div class="lk-sec"><h2>Words</h2></div>{/if}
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
    {#key v.rallyPost?.id}<HeavyOffer text={v.comment} verb="send" />{/key}
    <input value={v.comment} oninput={v.onComment} placeholder="Say something to him, bra" />
    <button class="lk-ibtn fill" data-action="sendComment" onclick={v.sendComment} aria-label={v.a11y.send}><Icon name="send" /></button>
  </div>{/if}
</div>

<style>
  .body { display: flex; flex-direction: column; padding: 0 0 calc(96px * var(--lk-a)); }
  .words { margin-inline: 20px; }
  .scene { flex: none; padding-bottom: 14px; position: relative; isolation: isolate; }
  .top { position: relative; }
  .head { display: flex; align-items: flex-start; gap: var(--rel-xs); padding: 52px 12px 0 8px; }
  .titles { min-width: 0; padding-top: 8px; }
  .said { padding: 0 20px; text-align: center; }
  .post { margin: 0 0 8px; font: 500 calc(25px * var(--lk-a)) / 1.2 var(--lk-display); text-wrap: balance; overflow-wrap: anywhere; }
  .nm { color: var(--t-text); overflow-wrap: anywhere; }
  .backs { margin: 4px 0 14px; font-weight: 600; font-size: calc(15px * var(--lk-a)); color: var(--w-ember-text); }
  .stand.stood { background: transparent; color: var(--z-paper); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--z-paper) 55%, transparent); }
  .stand[aria-busy="true"] { opacity: 0.6; }
  .told { min-height: calc(24px * var(--lk-a)); margin-top: 10px; font-size: calc(15px * var(--lk-a)); line-height: 1.4; text-wrap: balance; }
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
