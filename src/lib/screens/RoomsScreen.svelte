<!-- R6: A11 Room discovery in the approved look. Today's words, rooms, order and handlers, from the same view model (v).
     Best experience: each room is a photo card (the website's "A real conversation" card); the other modes: warm tiles. -->
<script>
  import '$lib/look/look.css';
  import Icon from '$lib/look/FirstIcon.svelte';
  import Brand from '$lib/look/Brand.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
  const SLOT = new Set(['father', 'mind', 'rel', 'growth', 'money', 'faith', 'bmj']);
  // F25: the box filters the rooms on the phone; nothing is sent
  let q = $state('');
  const tiles = $derived(v.roomTiles.filter((/** @type {{ name: string, desc: string }} */ r) => (r.name + ' ' + r.desc).toLowerCase().includes(q.trim().toLowerCase())));
</script>

<div class="lk" data-screen-label="A11 Room discovery" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="brandbar"><Brand size={28} /></div>
    <div class="lk-bar nobrand"><div class="lk-titles"><div class="lk-title" role="heading" aria-level="1">Find your room</div><p class="lk-sub">Busier rooms carry more faces. No counts.</p></div></div>
    <label class="search"><Icon name="search" size={20} /><input type="search" aria-label="Search rooms" placeholder="Search rooms" bind:value={q} /></label>
    <div role="status">{#if q.trim() && !tiles.length}<p class="lk-note">No room matches “{q.trim()}”.</p>{/if}</div>
    <div class="grid">
      {#each tiles as r, i (r.id)}
        {@const wide = r.id === 'bmj'}
        <button class="room" class:wide class:alt={!photos() && i % 3 === 1} class:lk-dark-zone={photos() && SLOT.has(r.id)} data-action="r.open" onclick={r.open}>
          {#if SLOT.has(r.id)}<Photo slot={`room-${r.id}`} w={wide ? 720 : 340} h={wide ? 360 : 420} />{/if}
          <span class="lk-on-photo faces">{#each r.avs as a}<img src={a} alt="" width="28" height="28" />{/each}</span>
          <span class="lk-on-photo text"><span class="name">{r.name}</span><span class="desc">{r.desc}</span></span>
        </button>
      {/each}
    </div>
    <div class="lk-card start-card">
      <a class="start" href="/firesides/request" data-action="startFireside"><span class="plus"><Icon name="plus" /></span><span class="sw">Start a Fireside</span></a>
      <p class="lk-meta">New rooms open once a moderator has agreed to hold them.</p>
    </div>
  </div>
</div>

<style>
  .brandbar { padding: 48px 18px 0; }
  .lk-bar.nobrand { padding-top: 10px; }
  .search { display: flex; align-items: center; gap: var(--rel-sm); min-height: 52px; margin: 16px 16px 0; padding: 0 16px; border-radius: 3px; background: var(--t-surface); color: var(--t-line); box-shadow: var(--lk-lift); }
  .search input { flex: 1; min-width: 0; border: 0; background: transparent; outline: none; font: inherit; font-size: calc(15px * var(--lk-a)); color: var(--t-text); }
  .search input::placeholder { color: var(--t-line); }
  .search:focus-within { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--rel-sm); padding: 16px 16px 0; container-type: inline-size; }
  .room { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; gap: var(--rel-md); min-height: 212px; padding: 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); color: var(--t-text); text-align: left; box-shadow: var(--lk-lift); }
  .room.alt { background: var(--t-wash); box-shadow: none; }
  .room.wide { grid-column: 1 / -1; min-height: 164px; }
  .faces { display: flex; }
  .faces img { width: 28px; height: 28px; border-radius: 50%; margin-right: -8px; box-shadow: 0 0 0 2px var(--t-surface); }
  .room.lk-dark-zone .faces img { box-shadow: 0 0 0 2px var(--z-ink); }
  .text { display: flex; flex-direction: column; gap: 4px; }
  .name { font: 500 clamp(calc(17px * var(--lk-a)), 6.4cqi, calc(23px * var(--lk-a))) / 1.02 var(--lk-display); color: var(--t-text); overflow-wrap: anywhere; hyphens: manual; } /* GC6: CI's Chrome hyphenated "Relation-ships" at 320 px (U1); a room's name is never hyphenated; 6.4cqi leaves ~6 em of card for a 13-letter name at 320 px */
  .desc { font-size: calc(12.5px * var(--lk-a)); line-height: 1.38; color: var(--t-muted); }
  .start-card { margin-top: 12px; padding: 14px 18px 16px; }
  .start { display: flex; align-items: center; gap: var(--rel-md); width: 100%; min-height: 52px; padding: 0; border: 0; background: transparent; color: var(--t-text); text-decoration: none; }
  .plus { width: 28px; flex: none; display: grid; place-items: center; color: var(--w-ember-text); } /* 7 Nov: no tinted blobs behind icons */
  .sw { font: 500 calc(22px * var(--lk-a)) / 1.1 var(--lk-display); }
  .start-card .lk-meta { margin-top: 6px; }
</style>
