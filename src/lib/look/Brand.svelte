<!-- The MCSA brand mark, as the website draws it (Projects/mcsaworld/src/components/Shell.tsx Brand + Emblem.tsx):
     the emblem, then the spaced MCSA wordmark (Montserrat 700, tracked 0.32em). The emblem pair is copied byte-for-byte
     from mcsaworld/public/brand: the espresso artwork on light, the cream-and-copper artwork on dark. CSS shows one; both
     are lazy, so the hidden one is never downloaded. Used wherever "Men's Conference SA" / MCSA appears in the app chrome
     (operator, 11 Nov, via session B: the logo everywhere). Never on help or crisis screens, which stay plain.
     Logo rules (look.css "Brand"): at least 28px tall, clear space of half its height, never stretched, recoloured,
     outlined or set on a photograph without the scrim. -->
<script>
  /** @type {{ size?: number, wordmark?: boolean, href?: string, label?: string }} */
  let { size = 36, wordmark = true, href, label = 'MCSA' } = $props();
</script>

{#if href}
  <a class="lk-brand" {href} aria-label={label} style:--brand-size={`${size}px`}>
    <img class="on-light" src="/brand/mcsa-emblem.webp" alt="" width={size} height={size} loading="lazy" decoding="async" />
    <img class="on-dark" src="/brand/mcsa-emblem-light.webp" alt="" width={size} height={size} loading="lazy" decoding="async" />
    {#if wordmark}<span class="wm" aria-hidden="true">MCSA</span>{/if}
  </a>
{:else}
  <span class="lk-brand" role="img" aria-label={label} style:--brand-size={`${size}px`}>
    <img class="on-light" src="/brand/mcsa-emblem.webp" alt="" width={size} height={size} loading="lazy" decoding="async" />
    <img class="on-dark" src="/brand/mcsa-emblem-light.webp" alt="" width={size} height={size} loading="lazy" decoding="async" />
    {#if wordmark}<span class="wm" aria-hidden="true">MCSA</span>{/if}
  </span>
{/if}

<style>
  .lk-brand { display: inline-flex; align-items: center; gap: calc(var(--brand-size) / 3); min-height: 44px; color: var(--t-text); text-decoration: none; flex: none; }
  .lk-brand img { width: var(--brand-size); height: var(--brand-size); min-width: 28px; min-height: 28px; object-fit: contain; display: block; }
  .on-dark { display: none !important; }
  :global([data-theme='dark']) .on-light { display: none !important; }
  :global([data-theme='dark']) .on-dark { display: block !important; }
  .wm { font: 700 calc(14px * var(--access-text, 1)) / 1 'Montserrat', 'DM Sans', sans-serif; letter-spacing: 0.32em; color: var(--t-text); }
</style>
