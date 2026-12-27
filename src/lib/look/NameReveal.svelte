<!-- The website's logo moment on the first page (operator, 25 Dec 2026: docs/design/fire-2026-12-25). The emblem rises, then
     M C S Λ opens into Men's Conference South Africa. It is plain CSS on the server's own HTML: it starts with the first
     paint, needs none of the app's code, and ends on a finished page whatever loads or fails. static/hero-boot.js speeds it
     up on a tap or a key and keeps it from playing twice. Reduced motion, Battery saver, Calm screen and "Motion off" get
     the finished name, still. The live light (rays.js) is laid over the CSS one when the phone can draw it. -->
<script>
  import { onMount } from 'svelte';
  import { parts } from './mode.svelte.js';
  // M, C and S: Montserrat 500's own shapes (SIL Open Font License 1.1), drawn, so no second font is fetched. Λ is the website's.
  // `at`: where the letter stands while the four are one word, in letter heights from the left of the finished name.
  const NAME = [
    { d: 'M105 700V0H187L501 529H457L767 0H849L850 700H754L753 151H776L500 615H454L176 151H201V700Z', w: 975, at: 0.266, rest: 'en’s' },
    { d: 'M418 708Q338 708 270 682Q203 655 154 606Q104 558 76 493Q48 428 48 350Q48 272 76 207Q104 142 154 94Q204 45 272 18Q339 -8 419 -8Q500 -8 568 20Q637 47 685 101L620 164Q580 122 530 102Q480 81 423 81Q364 81 314 101Q263 121 226 157Q189 193 168 242Q148 292 148 350Q148 408 168 458Q189 507 226 543Q263 579 314 599Q364 619 423 619Q480 619 530 598Q580 578 620 535L685 598Q637 652 568 680Q500 708 418 708Z', w: 733, at: 1.441, rest: 'onference' },
    { d: 'M309 708Q229 708 156 684Q83 659 41 620L78 542Q118 577 180 600Q242 623 309 623Q370 623 408 609Q446 595 464 570Q482 546 482 515Q482 479 458 457Q435 435 398 422Q360 408 315 398Q270 388 224 374Q179 361 142 340Q104 319 81 284Q58 248 58 192Q58 138 86 92Q115 47 174 20Q234 -8 326 -8Q387 -8 447 8Q507 24 551 54L518 134Q473 104 423 90Q373 77 326 77Q267 77 229 92Q191 107 174 132Q156 157 156 188Q156 225 180 247Q203 269 240 282Q278 295 323 306Q368 316 414 329Q459 342 496 363Q534 384 557 419Q580 454 580 509Q580 562 551 608Q522 653 462 680Q401 708 309 708Z', w: 641, at: 2.374, rest: 'outh' },
    { d: 'M420 -10L840 700H655L420 288L185 700H0Z', w: 840, at: 3.215, rest: 'frica' }
  ];
  /** @type {HTMLCanvasElement} */
  let sky;
  let live = $state(false);
  onMount(() => {
    const root = document.documentElement;
    let gone = false, stop = () => {};
    if (parts().motion && !root.hasAttribute('data-hi') && !root.hasAttribute('data-access-calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      import('./rays.js').then((m) => { if (!gone) stop = m.rays(sky, (on) => { live = on; }); }, () => {}); // no light code: the CSS light stays
    // he has seen it: coming back from Help or the reading settings finds the finished name
    return () => { gone = true; stop(); root.setAttribute('data-hi', 'done'); };
  });
</script>

<div class="name" role="img" aria-label="Men’s Conference South Africa">
  <div class="sky"><div class="sun" class:under={live}></div><canvas class="rays" class:live bind:this={sky} width="420" height="420"></canvas></div>
  <div class="all">
    <div class="emblem">
      <img class="on-light" src="/brand/mcsa-emblem.webp" alt="" loading="lazy" fetchpriority="high" />
      <img class="on-dark" src="/brand/mcsa-emblem-light.webp" alt="" loading="lazy" fetchpriority="high" />
    </div>
    <div class="lines">
      {#each NAME as l, i}
        <div class="line" style:--i={i} style:--at={l.at}>
          <span class="cut"><svg viewBox="0 -10 {l.w} 720" style:width="{l.w / 1000}em"><path d={l.d} /></svg></span><span class="rest">{l.rest}</span>
        </div>
      {/each}
    </div>
    <p class="line2">Better men. Better nation.</p>
  </div>
</div>

<style>
  /* --s: one letter's height. --e: the emblem before it settles; it is laid out at its settled size. */
  .name { --s: 46px; --e: 140px; --h: 380px; position: relative; flex: 1 0 300px; height: 300px; display: grid; place-items: center; container-type: size; color: var(--t-text); }
  .all { position: relative; display: flex; flex-direction: column; align-items: center; }
  @supports (width: 1cqh) { .name > * { --s: min(14.2cqw, 10.8cqh, 64px); --e: min(40cqw, 30cqh, 168px); --h: 100cqh; } }
  .emblem { width: calc(var(--e) * 0.62); height: calc(var(--e) * 0.62); }
  .emblem img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .on-dark { display: none !important; }
  :global([data-theme="dark"]) .on-dark { display: block !important; }
  :global([data-theme="dark"]) .on-light { display: none !important; }
  .lines { width: 4.32em; margin-top: 0.34em; font-size: var(--s); }
  .line { display: flex; align-items: flex-end; height: 1em; margin-bottom: 0.04em; line-height: 1; white-space: nowrap; }
  .cut { flex: none; height: 1em; overflow: hidden; color: var(--w-ember); }
  .cut svg { display: block; height: 0.72em; margin-top: 0.14em; fill: currentColor; overflow: visible; }
  .rest { margin-left: 0.05em; font: italic 500 1.06em/1 "MCSA Name", "Cormorant Garamond", Georgia, serif; font-synthesis: none; }
  .line2 { margin: 24px 0 0; padding-left: 0.3em; text-align: center; color: var(--t-muted); font: 700 calc(11px * var(--lk-a)) / 1.5 var(--lk-label); letter-spacing: 0.26em; text-transform: uppercase; }
  .line2::before { content: ''; display: block; width: 76px; height: 1px; margin: 0 auto 16px; background: var(--w-ember); }

  .sky { position: absolute; inset: 0; overflow: hidden; } /* the light is wider than the phone; the words are never cut with it */
  .sun, .rays { position: absolute; left: 50%; top: 24%; translate: -50% -50%; border-radius: 50%; pointer-events: none; }
  .sun { width: min(98cqw, 86cqh); aspect-ratio: 1; transition: opacity 1s;
    background: radial-gradient(circle, color-mix(in srgb, var(--t-surface) 95%, transparent) 8%, color-mix(in srgb, var(--z-glow) 48%, transparent) 30%, color-mix(in srgb, var(--z-glow) 20%, transparent) 50%, transparent 70%); }
  :global([data-theme="dark"]) .sun { background: radial-gradient(circle, color-mix(in srgb, var(--w-ember) 40%, transparent), color-mix(in srgb, var(--w-ember) 16%, transparent) 42%, transparent 70%); }
  .sun.under { opacity: 0.65; }
  .rays { width: min(195cqw, 150cqh); height: min(195cqw, 150cqh); opacity: 0; transition: opacity 1.2s; }
  .rays.live { opacity: 0.7; }

  /* The website's numbers (LogoMoment), about 4 seconds in all. Only transform and opacity move. */
  @media (prefers-reduced-motion: no-preference) {
    :global(html:not([data-mode="saver"], [data-still], [data-access-calm], [data-hi])) .name {
      .sun { animation: glow 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) both; }
      .emblem { animation: rise 1.1s 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94) both, settle 1s 2s cubic-bezier(0.45, 0, 0.55, 1) both; }
      .cut { animation: open 1s calc(2s + var(--i) * 0.05s) cubic-bezier(0.45, 0, 0.55, 1) both; }
      .cut svg { animation: up 0.8s calc(0.55s + var(--i) * 0.1s) cubic-bezier(0.25, 0.46, 0.45, 0.94) both; }
      .rest { animation: write 0.5s calc(2.8s + var(--i) * 0.22s) cubic-bezier(0.25, 0.46, 0.45, 0.94) both; }
      .line2 { animation: show 0.5s 3.4s linear both; }
    }
  }
  @keyframes glow { from { opacity: 0; transform: scale(0.35); } }
  /* faintly there from the first paint: he never opens on an empty page */
  @keyframes rise { from { opacity: 0.25; translate: 0 90px; } }
  /* from the middle, at full size, to its place above the name */
  @keyframes settle { from { transform: translateY(calc(var(--s) * 1.54 + var(--h) * 0.02)) scale(1.613); } }
  /* from one word, M C S Λ, to four lines */
  @keyframes open { from { transform: translate(calc(var(--at) * 1em), calc(var(--e) * 0.19 + var(--h) * 0.02 + 1.62em - var(--i) * 1.04em)); } }
  @keyframes up { from { transform: translateY(125%); } }
  /* it stands in its place from the start, wiped in when its letter is home; only the letters travel */
  @keyframes write { from { clip-path: inset(-10% 110% -25% 0); transform: translateX(-24px); } to { clip-path: inset(-10% -10% -25% -4%); transform: none; } }
  @keyframes show { from { opacity: 0; } }
</style>
