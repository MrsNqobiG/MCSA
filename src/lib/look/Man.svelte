<!-- One man in his slot: his picture standing on the ground, his shadow under him, the firelight on the side the fire is.
     He is decoration: whatever he means is also written. --man-h is his height. -->
<script>
  import { photos } from './mode.svelte.js';
  import { picture, drawn } from './men.js';
  /** @type {{ who: string, side?: 'left' | 'right' | 'none' }} */
  let { who, side = 'none' } = $props();
  let lost = $state(''); // a photograph that did not come: the drawn man stands there
  const src = $derived(((/** @type {string} */ s) => (s === lost ? drawn(who) : s))(picture(who, photos())));
  // G17: written as onerror={…}, Svelte puts it in the server's page as inline script, which the page's security policy blocks
  const watch = (/** @type {string} */ now) => (/** @type {HTMLImageElement} */ img) => {
    const fail = () => { lost = now; };
    if (img.complete && !img.naturalWidth && img.currentSrc) fail();
    img.addEventListener('error', fail);
    return () => img.removeEventListener('error', fail);
  };
</script>

<span class="slot {side}" aria-hidden="true">
  <img {src} alt="" height="160" draggable="false" {@attach watch(src)} />
  {#if side !== 'none'}<i style:--him="url({src})"></i>{/if}
</span>

<style>
  .slot { position: relative; display: inline-block; height: var(--man-h, 96px); pointer-events: none; }
  .slot::before { content: ''; position: absolute; left: 12%; right: 12%; bottom: -3%; height: 8%; border-radius: 50%; background: color-mix(in srgb, var(--z-ink) 72%, transparent); }
  img { position: relative; display: block; height: 100%; width: auto; max-width: none; }
  i { position: absolute; inset: 0; mix-blend-mode: soft-light; -webkit-mask: var(--him) center / 100% 100% no-repeat; mask: var(--him) center / 100% 100% no-repeat; }
  .right i { background: linear-gradient(to left, var(--z-ember-text), transparent 62%); }
  .left i { background: linear-gradient(to right, var(--z-ember-text), transparent 62%); }
</style>
