<!-- The fire on Home (operator, 25 Dec 2026: docs/design/fire-2026-12-25). Up to six of the posts Home already shows him sit round
     it; the one in front is read large. He turns the ring with the arrows, the arrow keys, a tap on a man, or by dragging. It asks
     the server for nothing and says nothing about who is here now. Loaded with Home only. New words: ⟦COPY-UNREVIEWED⟧ -->
<script>
  import { onMount, untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import { moving, photos } from './mode.svelte.js';
  import { ringPosts, place, frontOf, settle, turn, toward, short } from './ring.js';
  /** @type {{ posts: import('./ring.js').Post[], waiting: boolean, rest: (id: string) => void }} */
  let { posts, waiting, rest } = $props();
  const men = $derived(ringPosts(posts));
  const n = $derived(men.length);

  let at = $state(0), goal = 0, frame = 0;
  let front = $state(/** @type {string | null} */ (null)); // his post, not his seat: the list can change under him
  let said = $state('');
  const i = $derived(n ? Math.max(0, frontOf(at, n)) : 0);
  const p = $derived(men[i]);
  const words = $derived(p ? short(p.text) : { text: '', cut: false });
  const stopTurning = () => { cancelAnimationFrame(frame); frame = 0; };
  $effect.pre(() => { // new posts came, or one went: the man in front stays in front if he is still here
    const ids = men.map((m) => m.id);
    untrack(() => {
      const seat = ids.indexOf(front ?? '');
      if (seat >= 0 && seat === frontOf(goal, ids.length)) return;
      stopTurning(); at = goal = Math.max(0, seat);
      if (seat < 0) front = null;
    });
  });
  function roll() {
    at += (goal - at) * 0.16;
    if (Math.abs(goal - at) < 0.004) { at = goal; frame = 0; return; }
    frame = requestAnimationFrame(roll);
  }
  /** @param {number} to @param {boolean} [tell] */
  function go(to, tell = true) {
    stopTurning(); goal = to;
    if (moving()) roll(); else at = to;
    const m = men[frontOf(to, n)];
    front = m.id;
    if (tell) said = `${m.name}, ${m.room}. ${short(m.text).text}`;
  }
  const step = (/** @type {1 | -1} */ way) => go(turn(goal, way, n));

  /** @type {HTMLElement} */ let stage;
  let drag = /** @type {{ x: number, at: number, id: number } | null} */ (null), dragged = false;
  function down(/** @type {PointerEvent} */ e) { if (n > 1 && e.isPrimary && e.button === 0) { drag = { x: e.clientX, at, id: e.pointerId }; dragged = false; } }
  function move(/** @type {PointerEvent} */ e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 8) return;
    if (!dragged) { dragged = true; stopTurning(); stage.setPointerCapture(e.pointerId); }
    at = drag.at - dx / 96;
  }
  function up(/** @type {PointerEvent} */ e) { if (drag && e.pointerId === drag.id) { drag = null; if (dragged) go(settle(at, n)); } }
  function key(/** @type {KeyboardEvent} */ e) {
    if (n < 2 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1);
    /** @type {HTMLElement | null} */ (stage.querySelector(`[data-seat="${frontOf(goal, n)}"]`))?.focus({ preventScroll: true });
  }

  let canvas = $state.raw(/** @type {HTMLCanvasElement | undefined} */ (undefined));
  let sky = $state.raw(/** @type {HTMLCanvasElement | undefined} */ (undefined));
  let live = $state(false);
  /** @type {{ spark: () => void, out: () => void } | undefined} */ let fire;
  let ready = $state(false); // the page first, the fire after
  onMount(() => {
    const later = setTimeout(() => { ready = true; }, 400), thrown = () => fire?.spark();
    addEventListener('mcsa:reacted', thrown); // a Respect or Solidarity the server has saved
    return () => { clearTimeout(later); stopTurning(); removeEventListener('mcsa:reacted', thrown); };
  });
  $effect(() => {
    if (!ready || !moving() || !canvas) return;
    const at = canvas, sparks = (photos() && sky) || null; // sparks in Best experience only
    let gone = false;
    import('./fire.js').then((m) => { if (!gone) fire = m.light(at, sparks, (on) => { live = on; }); }).catch(() => {}); // the still flame stays
    return () => { gone = true; fire?.out(); fire = undefined; live = false; };
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (the arrows and every man are buttons; dragging is one more way) -->
<div class="stage" bind:this={stage} role="group" aria-label="Round the fire" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={key}
  onclickcapture={(e) => { if (dragged) { e.stopPropagation(); dragged = false; } }}>
  <span class="glow" aria-hidden="true"></span>
  <span class="fire" aria-hidden="true" data-fire={live ? 'live' : 'still'}>
    <img src="/fire/flame.webp" alt="" width="126" height="160" class:gone={live} draggable="false" />
    <!-- a canvas that has lost its picture can't get it back: each lighting has its own -->
    {#key moving()}<canvas bind:this={canvas} width="126" height="160" class:gone={!live}></canvas>{/key}
  </span>
  <svg class="logs" viewBox="0 0 116 34" aria-hidden="true"><ellipse cx="58" cy="27" rx="56" ry="7" class="ash" /><path d="M18 26 84 13" class="l1" /><path d="M98 26 32 13" class="l2" /><path d="M34 27h50" class="l3" /></svg>
  {#each men as m, k (m.id)}
    {@const s = place(k, at, n)}
    <button class="man" class:front={k === i} data-seat={k} data-action="ring.man" aria-label="Hear {m.name}" aria-current={k === i} tabindex={k === i ? 0 : -1}
      style:--x={s.x} style:--y={s.y} style:--s={s.scale} style:--dim={(1 - s.near) * 0.25} style:z-index={s.y > 0.1 ? 4 + Math.round(s.near * 10) : 1} onclick={() => go(toward(goal, k, n))}>
      <img src={m.av} alt="" width="84" height="84" draggable="false" />
    </button>
  {/each}
  <canvas class="sky" bind:this={sky} aria-hidden="true"></canvas>
</div>

{#if p}
  <div class="say" data-ring-post={p.id}>
    <div class="who">
      <span class="tx"><button class="name" data-action="ring.member" onclick={p.openMember}>{p.name}</button>{#if p.expert}<span class="verified">Verified</span>{/if}<span class="lk-meta">{p.room}, {p.time}</span></span>
      {#if n > 1}<button class="arrow" data-action="ring.back" aria-label="Previous post" onclick={() => step(-1)}><Icon name="back" size={24} /></button><button class="arrow on" data-action="ring.next" aria-label="Next post" onclick={() => step(1)}><Icon name="back" size={24} /></button>{/if}
    </div>
    <div class="words" class:long={p.text.length > 72}>
      {#if p.kept && !words.cut}<p>{words.text}</p>{:else}<button data-action="ring.open" onclick={() => (p.kept ? rest(p.id) : p.open())}>{words.text}{#if words.cut}{' '}<span class="rest">Read the rest</span>{/if}</button>{/if}
    </div>
    {#if !p.kept}
      <div class="acts">
        <button class="lk-act react" aria-pressed={p.respectBorder === 'var(--t-text)'} data-action="ring.respect" onclick={p.respect}><Icon name="hand-fist" size={26} />Respect{#if p.respectN}<span class="n">{p.respectN}</span>{/if}</button>
        <button class="lk-act react" aria-pressed={p.solBorder === 'var(--t-text)'} data-action="ring.solidarity" onclick={p.solidarity}><Icon name="handshake" size={26} />Solidarity{#if p.solN}<span class="n">{p.solN}</span>{/if}</button>
        <button class="lk-act quiet" data-action="ring.report" onclick={p.report}><Icon name="flag" size={17} />Report</button>
      </div>
    {/if}
  </div>
  <p class="sr" role="status">{said}</p>
{:else if waiting}<div class="say hold" aria-hidden="true"></div>{/if}

<style>
  .stage { --h: clamp(188px, 29vh, 262px); position: relative; height: var(--h); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
  .glow { position: absolute; inset-inline: 0; top: 62%; height: 180px; translate: 0 -50%; pointer-events: none; /* as wide as the screen, never wider */ background: radial-gradient(240px 90px at 50% 50%, color-mix(in srgb, var(--z-glow) 78%, transparent), color-mix(in srgb, var(--z-glow) 30%, transparent) 46%, transparent); }
  .fire { position: absolute; z-index: 2; left: 50%; bottom: 33%; height: calc(var(--h) * 0.74); aspect-ratio: 126 / 160; translate: -50% 0; pointer-events: none; }
  .fire > * { position: absolute; inset: 0; width: 100%; height: 100%; }
  .gone { visibility: hidden; }
  .logs { position: absolute; z-index: 3; left: 50%; bottom: 28%; width: 104px; translate: -50% 0; pointer-events: none; }
  .logs path { stroke-width: 10; stroke-linecap: round; stroke: var(--w-copper-deep); }
  .logs .l1 { stroke: color-mix(in srgb, var(--z-ember-text) 40%, var(--z-ink)); } .logs .l2 { stroke: color-mix(in srgb, var(--z-ember-text) 54%, var(--z-ink)); } .logs .l3 { stroke: color-mix(in srgb, var(--z-ember-text) 28%, var(--z-ink)); }
  .ash { fill: color-mix(in srgb, var(--z-ink) 60%, transparent); }
  .man { position: absolute; left: 50%; top: 59%; width: 84px; height: 84px; margin: -42px 0 0 -42px; padding: 0; border: 0; border-radius: 50%; background: var(--z-ink);
    transform: translate(calc(var(--x) * min(38vw, 164px)), calc(var(--y) * var(--h) * 0.215)) scale(var(--s)); }
  .man img { display: block; width: 100%; height: 100%; border-radius: 50%; opacity: calc(1 - var(--dim)); }
  .man.front { box-shadow: 0 0 0 3px var(--t-page), 0 0 0 5px var(--w-ember); }
  .sky { position: absolute; z-index: 20; inset: -60px 0 0; width: 100%; height: calc(100% + 60px); pointer-events: none; }
  .say { padding: 6px var(--lk-m) 14px; }
  .hold { min-height: calc(222px * var(--lk-a)); }
  .who { display: flex; align-items: center; min-height: 48px; }
  .tx { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; column-gap: 8px; }
  .name { min-height: 48px; min-width: 48px; padding: 0; border: 0; background: transparent; font-weight: 700; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; text-align: left; }
  .verified { font: 700 calc(9.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); background: var(--t-wash); padding: 5px 7px; border-radius: 3px; }
  .arrow { width: 48px; height: 48px; flex: none; display: grid; place-items: center; padding: 0; border: 0; background: transparent; }
  .arrow.on { rotate: 180deg; margin-right: -12px; }
  .words { min-height: calc(104px * var(--lk-a)); margin: 2px 0 6px; } /* room for four lines: the buttons stay put when the man in front changes */
  .words > * { width: 100%; min-height: 48px; padding: 0; border: 0; background: transparent; text-align: left; font: 500 calc(30px * var(--lk-a)) / 1.13 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; text-wrap: pretty; }
  .words.long > * { font-size: calc(23px * var(--lk-a)); line-height: 1.17; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; column-gap: 22px; }
  .acts .quiet { margin-left: auto; }
  .rest { font: 600 calc(14px * var(--lk-a)) / 1.2 "DM Sans", system-ui, sans-serif; text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; color: var(--w-ember-text); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
