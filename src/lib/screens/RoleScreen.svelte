<!-- R10: A1 Role fork in the approved look. Today's words and handlers (v): the two role cards and "You can change this
     later." Nothing added. G122
     (docs/design/fire-2026-12-25): open type; the two ways in keep their cards (operator, 26 Dec). -->
<script>
  import '$lib/look/look.css';
  import Brand from '$lib/look/Brand.svelte';
  import Icon from '$lib/look/FirstIcon.svelte';
  let { v } = $props();
</script>

<div class="lk lk-open role" data-screen-label="A1 Role fork" data-motion>
  <div class="lk-scroll" tabindex="0">
    <div class="brandbar"><Brand size={28} /></div>
    <div class="head"><div class="lk-title" role="heading" aria-level="1">Hola, mfethu.</div><p class="lk-sub">What brings you here?</p></div>
    <a class="pick" data-action="goPopiaMember" href="/welcome/story"><!-- F22, ON-28: the short story, then A2 -->
      <img class="lk-av" src="/avatars/a1.png" alt="" width="52" height="52" />
      <span class="tx"><b>I'm here for the majita</b><span class="lk-meta">Join the rooms. Talk. Listen.</span></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
    </a>
    <button class="pick" data-action="goPopiaPro" onclick={v.goPopiaPro}>
      <img class="lk-av" src="/avatars/a6.png" alt="" width="52" height="52" />
      <span class="tx"><b>I'm a professional</b><span class="lk-meta">Offer time and expertise. We verify by hand before you meet any of the guys.</span></span><span class="chev" aria-hidden="true"><Icon name="chevron" size={20} /></span>
    </button>
    <p class="lk-note">You can change this later.</p>
  </div>
</div>

<style>
  .brandbar { padding: 48px 18px 0; }
  /* U5 (audit gap 6): the brand stays at the top; the greeting and both choices sit in the lower part of the screen,
     where a thumb reaches, instead of leaving the bottom half empty. On a short screen the space collapses to nothing. */
  .role .lk-scroll { display: flex; flex-direction: column; gap: var(--rel-sm); padding-bottom: calc(112px * var(--lk-a)); } /* the kit's own: clears the sync line (bottom 88px) */
  .head { margin-top: auto; padding: 32px var(--lk-m) 10px; }
  .chev { flex: none; color: var(--t-muted); display: grid; place-items: center; }
  .role .pick + .pick { margin-top: 0; } /* the column gap spaces them now */
  .pick { flex: none; display: flex; align-items: center; gap: var(--rel-md); width: calc(100% - 2 * var(--lk-m)); min-height: 96px; margin-inline: var(--lk-m); padding: 20px 16px 20px 18px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); text-align: left; text-decoration: none; box-sizing: border-box; }
  .pick .lk-av { width: 52px; height: 52px; flex: none; }
  .pick .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .head .lk-title { font-size: min(calc(48px * var(--lk-a)), 16vw); }
  .pick b { color: var(--t-text); overflow-wrap: anywhere; font: 500 min(calc(28px * var(--lk-a)), 11vw) / 1.1 var(--lk-display); } /* never so big that a word breaks */
</style>
