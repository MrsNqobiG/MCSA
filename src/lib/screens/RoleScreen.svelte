<!-- R10: A1 Role fork in the approved look. Today's words and handlers (v): the two role cards and "You can change this
     later." Nothing added. -->
<script>
  import '$lib/look/look.css';
  import Brand from '$lib/look/Brand.svelte';
  let { v } = $props();
</script>

<div class="lk role" data-screen-label="A1 Role fork">
  <div class="lk-scroll" tabindex="0">
    <div class="brandbar"><Brand size={28} /></div>
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Hola, mfethu.</div><p class="lk-sub">What brings you here?</p></div>
    <button class="lk-card pick" data-action="goPopiaMember" onclick={v.goPopiaMember}>
      <img class="lk-av" src="/avatars/a1.png" alt="" width="52" height="52" />
      <span class="tx"><b>I'm here for the majita</b><span class="lk-meta">Join the rooms. Talk. Listen.</span></span>
    </button>
    <button class="lk-card pick" data-action="goPopiaPro" onclick={v.goPopiaPro}>
      <img class="lk-av" src="/avatars/a6.png" alt="" width="52" height="52" />
      <span class="tx"><b>I'm a professional</b><span class="lk-meta">Offer time and expertise. We verify by hand before you meet any of the guys.</span></span>
    </button>
    <p class="lk-note">You can change this later.</p>
  </div>
</div>

<style>
  .brandbar { padding: 48px 18px 0; }
  .head { padding: 18px 20px 18px; }
  .pick { display: flex; align-items: center; gap: var(--rel-md); width: calc(100% - 32px); padding: 18px; border: 0; text-align: left; }
  .pick .lk-av { width: 52px; height: 52px; flex: none; }
  .pick .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .pick b { color: var(--t-text); font: 500 calc(21px * var(--lk-a)) / 1.1 var(--lk-display); }
</style>
