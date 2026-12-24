<!-- R10: A0 Landing in the approved look (the website's hero). Today's words and handlers (v): the i18n headline/tag/enter/
     need bindings, the wall of faces, the language pills, "I need help now" (goHelp), the accessibility link, and the
     "Help is always one tap away" line. In Best experience a dusk photograph sits behind the wall; the plain modes show a
     warm tone. The help button and its line are never cut off. -->
<script>
  import '$lib/look/look.css';
  import Brand from '$lib/look/Brand.svelte';
  import Photo from '$lib/look/Photo.svelte';
  import { wallFace } from '$lib/look/wall-face.js';
  import { photos } from '$lib/look/mode.svelte.js';
  let { v } = $props();
</script>

<div class="lk landing" data-screen-label="A0 Landing" data-motion>
  <div class="lk-scroll" tabindex="0">
    <header class="hero" class:lk-dark-zone={photos()}>
      <Photo slot="today" w={720} h={420} eager />
      <div class="lk-on-photo top"><Brand size={34} wordmark={false} /><span class="fullname">Men’s Conference<br>South Africa</span></div>
      <div class="lk-on-photo wall" aria-hidden="true">
        {#each v.wallRows as row}
          <div class="row">{#each row.faces as w}<img src={wallFace(w.av)} alt="" width="34" height="34" fetchpriority="low" decoding="async" />{/each}</div>
        {/each}
      </div>
      <div class="lk-on-photo say">
        <div class="hl" role="heading" aria-level="1">{v.t.headline}</div>
        <p class="tag">{v.t.tag}</p>
      </div>
    </header>
    <div class="acts">
      <!-- F22, ON-27: the 18+ step is this one tap, on the landing itself, before any content -->
      <p class="age" id="age">MCSA is for men 18 and over.</p>
      <button class="lk-btn wide" data-action="goRole" onclick={v.goRole} aria-describedby="age">I'm 18 or older. {v.t.enter}</button>
      <button class="help" data-action="goHelp" form="help-now" onclick={v.goHelp}>{v.t.need}</button>
      <a class="ease" href="/welcome/under-18">I'm under 18</a>
      <div class="lk-seg langs" role="group" aria-label="Language">{#each v.langs as l}<button data-action="l.pick" onclick={l.pick} aria-pressed={l.bg === 'var(--t-text)'}>{l.label}</button>{/each}</div>
      <a class="ease" href="/welcome/about">What is MCSA?</a>
      <a class="ease" href="/welcome/someone-else">I'm here for someone else</a>
      <a class="ease" href="/access" data-access-link="chip">Make it easier to read or hear</a>
      <p class="oneTap">Help is always one tap away — no account needed.</p>
      <p class="oneTap" role="status" data-saving></p>
    </div>
  </div>
</div>

<style>
  .landing .lk-scroll { padding-bottom: calc(40px * var(--lk-a)); }
  .hero { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; min-height: 420px; padding: 44px 20px 28px; background: var(--t-page); background-image: var(--lk-wash); }
  .hero.lk-dark-zone { background-image: none; }
  /* F22: the name sits where the sky is brightest, so the top gets the photo's own dark shade */
  .hero.lk-dark-zone .top { position: relative; }
  .hero.lk-dark-zone .top::before { content: ''; position: absolute; z-index: -1; inset: -44px -20px -32px; background: linear-gradient(to bottom, color-mix(in srgb, var(--z-ink) 72%, transparent) 55%, transparent); }
  .top { display: flex; align-items: center; gap: 12px; margin-bottom: auto; }
  .fullname { font: 700 calc(13px * var(--lk-a)) / 1.15 var(--lk-label); letter-spacing: 0.1em; text-transform: uppercase; color: var(--t-text); }
  .wall { display: flex; flex-direction: column; gap: 5px; margin: 24px 0 20px; opacity: 0.9; }
  .wall .row { display: flex; gap: 5px; justify-content: center; }
  .wall img { width: 34px; height: 34px; border-radius: 50%; box-shadow: 0 0 0 2px color-mix(in srgb, var(--t-page) 60%, transparent); }
  .say { max-width: 22ch; }
  .hl { font: 500 calc(40px * var(--lk-a)) / 1.0 var(--lk-display); color: var(--t-text); letter-spacing: -0.01em; text-wrap: balance; }
  .tag { margin-top: 10px; font: 400 calc(22px * var(--lk-a)) / 1.2 var(--lk-hand); color: var(--w-ember-text); }
  .acts { display: flex; flex-direction: column; gap: 12px; padding: 22px 20px 0; }
  .help { min-height: 52px; padding: 0 22px; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); box-shadow: inset 0 0 0 1.5px var(--lk-hair); font: 700 calc(12px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.16em; text-transform: uppercase; }
  .langs { justify-content: center; margin-top: 4px; }
  .langs button { font-family: 'DM Sans', system-ui, sans-serif; letter-spacing: 0; font-weight: 600; font-size: calc(13px * var(--lk-a)); padding: 0 14px; }
  .ease { min-height: 48px; display: inline-flex; align-items: center; justify-content: center; color: var(--t-accent); font-weight: 600; font-size: calc(14px * var(--lk-a)); text-align: center; }
  .age { margin: 0; text-align: center; color: var(--t-text); }
  .oneTap { text-align: center; color: var(--t-muted); font-size: calc(13px * var(--lk-a)); line-height: 1.45; }
</style>
