<!-- R6: A11 Room discovery in the approved look. Today's words, rooms, order and handlers, from the same view model (v).
     Since 25 Dec (docs/design/fire-2026-12-25) one full-width band a room; the band he taps grows into the room's head.
     Best experience: his photograph; the other modes: warm brand tones. -->
<script>
  import { tick } from 'svelte';
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Brand from '$lib/look/Brand.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { moving, photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
  const SLOT = new Set(['father', 'mind', 'rel', 'growth', 'money', 'faith', 'bmj']);
  /** @param {{ open: () => void }} r @param {HTMLElement} band */
  function enter(r, band) {
    if (!photos() || !moving() || !document.startViewTransition) { r.open(); return; }
    band.style.viewTransitionName = 'lk-room';
    document.startViewTransition(async () => { band.style.viewTransitionName = ''; r.open(); await tick(); await tick(); });
  }
  // F25: the box filters the rooms on the phone; nothing is sent
  let q = $state('');
  const tiles = $derived(v.roomTiles.filter((/** @type {{ name: string, desc: string }} */ r) => (r.name + ' ' + r.desc).toLowerCase().includes(q.trim().toLowerCase())));
</script>

<div class="lk lk-open" data-screen-label="A11 Room discovery" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="lk-head"><div class="brandbar"><Brand size={32} /></div><div class="lk-title" role="heading" aria-level="1">Find your room</div><p class="lk-sub">Busier rooms carry more faces. No counts.</p></div>
    <label class="search"><Icon name="search" size={20} /><input type="search" aria-label="Search rooms" placeholder="Search rooms" bind:value={q} /></label>
    <div role="status">{#if q.trim() && !tiles.length}<p class="lk-note">No room matches “{q.trim()}”.</p>{/if}</div>
    <div class="bands">
      {#each tiles as r (r.id)}
        <button class="room lk-band lk-dark-zone" data-action="r.open" onclick={(e) => enter(r, e.currentTarget)}>
          {#if SLOT.has(r.id)}<Photo slot={`room-${r.id}`} w={r.id === 'bmj' ? 720 : 340} h={r.id === 'bmj' ? 360 : 420} />{/if}
          <span class="lk-on-photo text"><span class="name">{r.name}</span><span class="desc">{r.desc}</span></span>
          <span class="lk-on-photo faces">{#each r.avs as a}<img src={a} alt="" width="32" height="32" />{/each}</span>
        </button>
      {/each}
    </div>
    <div class="start-card">
      <a class="start" href="/firesides/request" data-action="startFireside"><span class="plus"><Icon name="plus" /></span><span class="sw">Start a Fireside</span></a>
      <p class="lk-meta">New rooms open once a moderator has agreed to hold them.</p>
    </div>
  </div>
</div>

<style>
  .brandbar { display: flex; align-items: center; height: 48px; }
  .search { display: flex; align-items: center; gap: 16px; min-height: 52px; margin: 0 var(--lk-m) 18px; padding: 0 16px; border-radius: 3px; background: var(--t-surface); color: var(--t-line); box-shadow: inset 0 0 0 1px var(--lk-hair); }
  .search input { flex: 1; min-width: 0; min-height: 48px; border: 0; background: transparent; outline: none; font: inherit; font-size: calc(16px * var(--lk-a)); color: var(--t-text); }
  .search input::placeholder { color: var(--t-line); }
  .search:focus-within { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .room { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; width: 100%; min-height: 144px; padding: 24px var(--lk-m) 16px; border: 0; color: var(--t-text); text-align: left; }
  .room + .room { border-top: 1px solid var(--t-page); }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .name { font: 500 calc(32px * var(--lk-a)) / 1 var(--lk-display); overflow-wrap: break-word; hyphens: manual; } /* GC6: a room's name is never hyphenated */
  .desc { font-size: calc(14.5px * var(--lk-a)); line-height: 1.35; color: var(--t-text); }
  .faces { flex: none; display: flex; }
  .faces img { width: 32px; height: 32px; border-radius: 50%; box-shadow: 0 0 0 2px var(--z-ink); }
  .faces img + img { margin-left: -10px; }
  .start-card { padding: 16px var(--lk-m) 0; }
  .start { display: flex; align-items: center; gap: 16px; min-height: 52px; color: var(--t-text); }
  .plus { flex: none; color: var(--w-ember-text); display: grid; }
  .sw { font: 500 calc(24px * var(--lk-a)) / 1.1 var(--lk-display); }
</style>
