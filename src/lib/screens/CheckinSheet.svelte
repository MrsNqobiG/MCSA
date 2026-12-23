<!-- R6: A9 Daily check-in, the sheet over Majita, in the approved look. Today's words, the five moods and their handlers
     (m.pickAndClose — the heaviest still goes straight to help, as wired), "Miss one, nothing breaks." and "Not today".
     Each face has its own mouth shape AND its word: colour never carries the meaning alone. -->
<script>
  import '$lib/look/look.css';
  import Face from '$lib/look/Face.svelte';
  let { v } = $props();
</script>

<div class="lk veil" data-screen-label="A9 Daily check-in">
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="checkin-title">
    <span class="grab" aria-hidden="true"></span>
    <span class="hero" style:--ring={v.mood.color}><img src={v.heroAv} alt="" width="88" height="88" /></span>
    <div class="lk-title t" id="checkin-title" role="heading" aria-level="1">Howzit today, mfethu?</div>
    <div class="faces">
      {#each v.moods as m}
        <button class="f" aria-pressed={m.ring !== 'transparent'} data-action="m.pickAndClose" form={m.opensHelp ? 'help-now' : undefined} onclick={m.pickAndClose}><Face id={m.id} color={m.color} big />{m.label}</button>
      {/each}
    </div>
    {#if v.streakMarks.length}<div class="streak" aria-hidden="true">{#each v.streakMarks as s}<i style:background={s.color}></i>{/each}</div>{/if}
    <p class="lk-meta c">Miss one, nothing breaks.</p>
    <button class="lk-btn ghost sm notnow" data-action="closeOverlay" onclick={v.closeOverlay}>Not today</button>
  </div>
</div>

<style>
  .veil { justify-content: flex-end; /* stacking by DOM order only: over the screen and tab bar, under the focused help link (review) */ background: color-mix(in srgb, var(--z-ink) 45%, transparent); }
  .sheet { display: flex; flex-direction: column; align-items: center; gap: var(--rel-md); padding: 12px 20px 40px; border-radius: 28px 28px 0 0; background: var(--t-surface); box-shadow: 0 -20px 60px -20px color-mix(in srgb, var(--z-ink) 50%, transparent); }
  .grab { width: 40px; height: 4px; border-radius: 2px; background: var(--t-wash); margin-bottom: 4px; }
  .hero { width: 96px; height: 96px; border-radius: 50%; padding: 4px; background: var(--ring); }
  .hero img { width: 100%; height: 100%; border-radius: 50%; display: block; }
  .t { text-align: center; font-size: calc(32px * var(--lk-a)); }
  .faces { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--rel-2xs); width: 100%; }
  .f { display: flex; flex-direction: column; align-items: center; gap: var(--rel-xs); min-height: 92px; padding: 10px 0; border: 0; border-radius: var(--lk-radius-card); background: transparent; color: var(--t-text); font-weight: 600; font-size: calc(13px * var(--lk-a)); overflow-wrap: anywhere; }
  .f[aria-pressed="true"] { background: var(--t-wash); box-shadow: inset 0 0 0 2px var(--w-ember); }
  .streak { display: flex; gap: var(--rel-xs); }
  .streak i { width: 20px; height: 9px; border-radius: 2px; }
  .c { text-align: center; }
  .notnow { min-width: 160px; }
</style>
