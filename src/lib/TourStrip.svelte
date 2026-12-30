<svelte:options css="injected" />
<!-- ON-30 (L1110): one stop of the tour, on the real screen it is about. It sits above the bottom bar, never over help, a sheet or his
     codes, gives way to anything more important, and has no timer. Needing help ends it. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';
  import { at, end, where, type At } from '$lib/tour';

  const copy = ONBOARDING_CONFIG.on30, stops = copy.stops;
  let now = $state<At | null>(where()), said = $state('');
  const stop = $derived(now ? stops[now.stop]! : null);
  const url = (href: string) => new URL(href, 'http://x');
  const screen = $derived(stop ? url(stop.href).searchParams.get('screen') : null);
  const here = $derived(stop !== null && page.url.pathname === url(stop.href).pathname);
  const last = $derived(!now || now.only || now.stop === stops.length - 1);
  // filled after the region exists, so a screen reader reads it out
  $effect(() => { if (!stop || !here) return; const words = `${stop.heading}. ${stop.line}`, t = setTimeout(() => { said = words; }, 50); return () => clearTimeout(t); });

  function over() { end(); now = null; }
  function go(to: number) {
    const was = stops[now!.stop]!.href, next = stops[to]!.href;
    if (!at(to)) return over();
    now = where();
    if (next !== was) location.assign(next);
  }
  // any way to help, on any page while the tour is under way: the tour is over
  onMount(() => {
    const gone = (e: Event) => { if ((e.target as Element | null)?.closest?.('a[href^="/help"], a[href^="tel:"], [form="help-now"]')) over(); };
    addEventListener('click', gone, true);
    return () => removeEventListener('click', gone, true);
  });
  onMount(() => {
    const phone = document.querySelector('.phone');
    if (!phone) return;
    const look = () => { if (['help', 'crisis'].includes(phone.getAttribute('data-screen') ?? '')) over(); };
    const watch = new MutationObserver(look); watch.observe(phone, { attributes: true, attributeFilter: ['data-screen'] }); look();
    return () => watch.disconnect();
  });
</script>

{#if now && stop && here}
  <section class="tour-strip lk-float" aria-label={copy.title} data-tour-stop={stop.number} data-on={screen}>
    <div class="top"><p class="n">{now.only ? stop.screen : `Stop ${stop.number} of ${stops.length}`}</p>{#if !last}<button type="button" class="link" data-action="on30.skip" onclick={over}>{copy.skipLabel}</button>{/if}</div>
    <h2>{stop.heading}</h2>
    <p class="line">{stop.line}</p>
    <p class="sr" role="status">{said}</p>
    <div class="acts">
      {#if !now.only && now.stop > 0}<button type="button" class="link" data-action="on30.back" onclick={() => go(now!.stop - 1)}>{copy.backLabel}</button>{/if}
      <button type="button" class="go" data-action={last ? 'on30.done' : 'on30.next'} onclick={() => (last ? over() : go(now!.stop + 1))}>{last ? copy.doneLabel : copy.nextLabel}</button>
    </div>
    {#key stop.number}<ReadAloud lines={[stop.heading, stop.line]} label="Read aloud"/>{/key}
  </section>
{/if}

<style>
  .tour-strip { position: fixed; z-index: 39; left: 12px; right: 12px; bottom: calc(96px + env(safe-area-inset-bottom, 0px)); max-width: 440px; max-height: calc(100dvh - 220px); overflow-y: auto; margin: 0 auto; padding: 8px 16px 14px; border: 1px solid var(--t-line); border-radius: 3px; background: var(--t-surface); color: var(--t-text); }
  h2, p { margin: 0; }
  h2 { font-size: calc(18px * var(--access-text, 1)); line-height: 1.25; }
  .line { margin-top: 4px; font-size: calc(15px * var(--access-text, 1)); line-height: 1.45; }
  .n { font-size: calc(13px * var(--access-text, 1)); font-weight: 700; }
  .top, .acts { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 20px; }
  .acts { margin: 8px 0; justify-content: flex-end; }
  .acts .link { margin-right: auto; }
  button { min-height: 48px; min-width: 48px; font: inherit; font-size: calc(15px * var(--access-text, 1)); font-weight: 700; color: inherit; cursor: pointer; }
  .link { padding: 0; border: 0; background: none; text-decoration: underline; }
  .go { padding: 0 20px; border: 1px solid var(--t-text); border-radius: 3px; background: var(--t-text); color: var(--t-surface); }
  .tour-strip :global(.aloud button) { letter-spacing: 0; text-transform: none; font-size: calc(15px * var(--access-text, 1)); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  :global(body:has(.app-notice)) .tour-strip, :global(body:has([data-plain], ol.codes, .mode-sheet)) .tour-strip { display: none; }
  :global(body:has(.phone:is([data-host="codes"], [data-host="join"]))) .tour-strip { display: none; }
  :global(body:has(.phone [aria-modal="true"])) .tour-strip { display: none; }
  :global(body:has(.phone [data-host-screen])) .tour-strip { display: none; }
  :global(body:not(:has(.phone[data-screen="home"]))) .tour-strip[data-on='home'] { display: none; }
  :global(body:not(:has(.phone[data-screen="settings"]))) .tour-strip[data-on='settings'] { display: none; }
</style>
