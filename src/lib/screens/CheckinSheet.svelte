<!-- A9 Daily check-in, over Majita. Since 25 Dec (docs/design/fire-2026-12-25, "Check-in and rally"): he brings the man who looks
     like today to the fire. A tap, a drag up to the fire, or the keyboard; "Check in" saves it, "Not today" is always there, and a
     second tap takes his pick back. The scale, the consent gate, what is stored and where each pick leads are as they were
     (m.pickAndClose). Heavy does not wait for "Check in" (operator, 25 Dec: "Help at once"): his button is a help-now button and
     every way of picking him presses that button. Each man always has his word: a pose or a colour never carries it alone.
     The lines under the men are new: ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<script>
  import '$lib/look/look.css';
  import Flame from '$lib/look/Flame.svelte';
  import Man from '$lib/look/Man.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { moving } from '$lib/look/mode.svelte.js';
  import { load, canVibrate } from '$lib/access-prefs.js';
  let { v } = $props();
  /** @type {Record<string, { fire: number, line: string }>} */
  const AT = {
    low: { fire: 0.74, line: 'Sit. Nobody needs you to talk.' },
    okay: { fire: 0.78, line: 'Still standing. That counts.' },
    good: { fire: 0.86, line: 'Sharp, my bra.' },
    strong: { fire: 0.96, line: 'Look at you. Lend some of that.' }
  };
  let picked = $state('');
  const him = $derived(v.moods.find((/** @type {{ id: string }} */ m) => m.id === picked));
  /** @type {Flame} */ let flame;
  /** @type {HTMLElement} */ let ground, here = $state.raw(/** @type {any} */ (undefined));

  /** @param {any} m @param {HTMLElement} from */
  function pick(m, from) {
    if (m.opensHelp) { m.pickAndClose(); return; }
    picked = picked === m.id ? '' : m.id; // the same man again: he goes back
    if (!picked) return;
    try { if (canVibrate(load())) navigator.vibrate(14); } catch { /* the phone refused */ }
    flame?.spark();
    const a = from.querySelector('img')?.getBoundingClientRect();
    if (a && moving()) requestAnimationFrame(() => { // he walks over from where he stood
      const b = here?.getBoundingClientRect(); if (!b?.height) return;
      here.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.bottom - b.bottom}px) scale(${a.height / b.height})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    });
  }

  // At very large text the tab bar is wider than a small phone, and the page behind can be pushed sideways, taking this sheet with it
  // and cutting off its left edge. While the sheet is up, the page stays put.
  /** @param {HTMLElement} sheet */
  function steady(sheet) {
    const page = /** @type {HTMLElement} */ (sheet.parentElement), back = () => { page.scrollLeft = 0; };
    back(); page.addEventListener('scroll', back);
    return () => page.removeEventListener('scroll', back);
  }

  // dragging: one more way to press his button, never the only one. Off when the sheet has to scroll (very large text)
  let tall = $state(0), room = $state(0);
  const drags = $derived(tall <= room + 1);
  let held = /** @type {{ at: HTMLElement, x: number, y: number, id: number } | null} */ (null), moved = false, near = $state(false);
  function down(/** @type {PointerEvent & { currentTarget: HTMLElement }} */ e) { moved = false; if (drags && e.isPrimary && e.button === 0) held = { at: e.currentTarget, x: e.clientX, y: e.clientY, id: e.pointerId }; }
  function move(/** @type {PointerEvent} */ e) {
    if (!held || e.pointerId !== held.id) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    if (!moved && Math.hypot(dx, dy) < 8) return;
    if (!moved) { moved = true; held.at.setPointerCapture(e.pointerId); }
    held.at.style.setProperty('--dx', dx + 'px'); held.at.style.setProperty('--dy', dy + 'px');
    near = e.clientY < ground.getBoundingClientRect().bottom;
  }
  function up(/** @type {PointerEvent} */ e) {
    if (!held || e.pointerId !== held.id) return;
    const { at } = held, brought = moved && e.type === 'pointerup' && near;
    held = null; near = false; at.style.removeProperty('--dx'); at.style.removeProperty('--dy');
    if (!moved) return; // a tap: the click that follows is his press
    setTimeout(() => { moved = false; }); // the click that ends a drag, if the browser sends one, is not a press
    if (brought && at.dataset.mood !== picked) { moved = false; at.click(); moved = true; } // the same press as a tap: Heavy's opens the numbers
  }
  function key(/** @type {KeyboardEvent & { currentTarget: HTMLElement }} */ e) { // moves between the men; Enter or Space picks. Passing Heavy opens nothing
    const by = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const men = [...e.currentTarget.querySelectorAll('button')], i = men.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement));
    men[(i + by + men.length) % men.length].focus();
  }
</script>

<div class="lk veil lk-dark-zone" class:near data-screen-label="A9 Daily check-in" {@attach steady}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="checkin-title" bind:clientHeight={room}>
    <div class="all" bind:clientHeight={tall}>
      <div class="night" aria-hidden="true"><Photo slot="room-faith" w={340} h={420} /></div>
      <div class="lk-title t" id="checkin-title" role="heading" aria-level="1">Howzit today, mfethu?</div>
      <div class="told" role="status">{#if him}<b>{him.label}</b><span>{AT[him.id]?.line ?? ''}</span>{:else}<span>Who are you today? Bring him to the fire.</span>{/if}</div>
      <div class="ground" bind:this={ground}>
        <span class="glow" style:--mood={him?.color ?? 'transparent'}></span>
        <Flame bind:this={flame} level={AT[picked]?.fire ?? 0.74} />
        {#if him}<span class="him" data-at-the-fire={him.id} bind:this={here}><Man who="today-{him.id}" side="right" /></span>{:else}<span class="spot" aria-hidden="true"></span>{/if}
      </div>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (every man is a button; the arrows only move between them) -->
      <div class="men" class:drags role="group" aria-label="Bring one man to the fire" onkeydown={key}>
        {#each v.moods as m (m.id)}
          <button class="f" aria-pressed={m.id === picked} data-action="m.pickAndClose" data-mood={m.id} form={m.opensHelp ? 'help-now' : undefined}
            onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}
            onclick={(e) => { if (moved) { e.preventDefault(); return; } pick(m, e.currentTarget); }}><Man who="today-{m.id}" />{m.label}</button>
        {/each}
      </div>
      <div class="end">
        <button class="lk-btn save" data-action="checkIn" disabled={!him} onclick={() => him?.pickAndClose()}>Check in</button>
        <button class="lk-btn ghost" data-action="closeOverlay" onclick={v.closeOverlay}>Not today</button>
        <p class="lk-meta">Miss one, nothing breaks.</p>
      </div>
    </div>
  </div>
</div>

<style>
  .veil { background: var(--z-ink); /* stacking by DOM order only: over the screen and tab bar, under the focused help link (review) */ }
  .sheet { flex: 1; min-height: 0; overflow-y: auto; color: var(--z-paper); }
  .all { position: relative; isolation: isolate; min-height: 100%; box-sizing: border-box; display: flex; flex-direction: column; padding: 64px 20px 20px; overflow: hidden; }
  .night { position: absolute; z-index: -1; inset: 0 0 34%; opacity: 0.4; -webkit-mask: linear-gradient(black 30%, transparent); mask: linear-gradient(black 30%, transparent); }
  .t { text-align: center; font-size: calc(28px * var(--lk-a)); color: inherit; }
  .told { min-height: calc(92px * var(--lk-a)); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; text-align: center; text-wrap: balance; font-size: calc(16px * var(--lk-a)); line-height: 1.35; }
  .told b { font: 500 calc(56px * var(--lk-a)) / 1 var(--lk-display); }
  .ground { --fire-x: 70%; --fire-y: 14%; --fire-h: min(100%, 250px); --fire-sit: 1; position: relative; flex: 1; min-height: 176px; max-height: 330px; margin-top: auto; }
  .glow { position: absolute; inset: -90px -16px -70px; pointer-events: none; background: radial-gradient(56% 40% at 68% 60%, color-mix(in srgb, var(--z-glow) 70%, transparent), transparent), radial-gradient(60% 46% at 42% 50%, var(--mood), transparent); opacity: 0.7; }
  .him, .spot { position: absolute; bottom: 8%; left: 32%; }
  .him { --man-h: min(100%, 236px); height: 92%; margin-left: -70px; width: 140px; display: flex; align-items: flex-end; justify-content: center; transform-origin: 50% 100%; }
  .spot { width: 96px; height: 22px; margin-left: -48px; border: 2px dashed color-mix(in srgb, var(--z-paper) 50%, transparent); border-radius: 50%; }
  .near .spot { background: color-mix(in srgb, var(--z-glow) 50%, transparent); border-color: var(--z-ember-text); }
  .men { display: grid; grid-template-columns: repeat(auto-fit, minmax(calc(54px * var(--lk-a)), 1fr)); gap: 4px 0; margin: 8px -12px 12px; }
  .f { --man-h: 84px; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; min-width: 0; min-height: 124px; padding: 8px 0; border: 0; border-radius: var(--lk-radius-btn); background: transparent; color: inherit; font-weight: 600; font-size: calc(14px * var(--lk-a)); }
  .f > :global(.slot) { transform: translate(var(--dx, 0), var(--dy, 0)); }
  .drags .f { touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
  .f[aria-pressed="true"] { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; background: color-mix(in srgb, var(--z-paper) 14%, transparent); }
  .f[aria-pressed="true"] > :global(.slot) { opacity: 0.3; }
  .end { display: grid; gap: 8px; }
  .end p { text-align: center; color: var(--z-sand); }
  .save:disabled { opacity: 0.45; }
  .end .ghost { background: transparent; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--z-paper) 55%, transparent); color: var(--z-paper); }
  .f[data-mood="heavy"] { --man-h: 70px; } /* his log is as wide as two men */
  @media (max-height: 700px) { /* a small phone: "Not today" on the first screen too */
    .all { padding: 48px 16px 12px; }
    .t { font-size: calc(24px * var(--lk-a)); }
    .told { min-height: calc(76px * var(--lk-a)); } .told b { font-size: calc(42px * var(--lk-a)); }
    .ground { min-height: 132px; } .men { margin: 4px -12px 8px; }
    .f { --man-h: 70px; min-height: 104px; } .f[data-mood="heavy"] { --man-h: 58px; }
    .end { grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(130px * var(--lk-a))), 1fr)); gap: 8px 12px; } .end p { grid-column: 1 / -1; }
  }
</style>
