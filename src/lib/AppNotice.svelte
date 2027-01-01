<svelte:options css="injected" />
<!-- F24: N82 "a new version is ready" and N83 "your phone cleared saved files", as a small bar over the page he is on. Fetched only
     when one of them happens. Never on a help or crisis screen, or the joining steps, never while his recovery codes show, never over the bottom bar. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { SYSTEM_RESILIENCE } from '$lib/system-resilience.js';
  import { neverAgain } from '$lib/battery';
  let { kind, close, who }: { who?: { handle: string; news: boolean }; kind: 'update' | 'cleared' | 'install' | 'refused' | 'leaving' | 'battery' | 'pin' | 'back' | 'react' | 'reactLost' | 'pictureLost'; close: (went?: boolean) => void } = $props();
  const copy = $derived(SYSTEM_RESILIENCE[kind === 'update' ? 'updateBar' : kind === 'install' ? 'installBar' : kind === 'refused' ? 'refusedBar' : kind === 'leaving' ? 'leavingBar' : kind === 'battery' ? 'batteryBar' : kind === 'pin' ? 'pinBar' : kind === 'back' ? 'backBar' : kind === 'react' ? 'reactBar' : kind === 'reactLost' ? 'reactLostBar' : kind === 'pictureLost' ? 'pictureLostBar' : 'clearedBar']);
  let warned = $state('');
  let said = $state(''); // filled after the region exists, so a screen reader reads it out
  onMount(() => { const t = setTimeout(() => { said ||= who ? copy.line.replace('{handle}', who.handle) + (who.news ? ' ' + SYSTEM_RESILIENCE.backBar.news : '') : copy.line; }, 50); return () => clearTimeout(t); });
  /** words in a box that a refresh would lose */
  const typed = () => Boolean(document.querySelector('[data-unsent]')) || [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea, input:not([type="checkbox"], [type="radio"], [type="hidden"])')].some((e) => e.value.trim() !== '' && e.value !== e.defaultValue);
  /** true: he has words here and has not been warned on this page yet */
  function hold() {
    if (warned === location.href || !typed()) return false;
    warned = location.href; said = SYSTEM_RESILIENCE.updateBar.typing;
    return true;
  }
  function refresh() { if (!hold()) location.assign(location.href.split('#')[0]); } // not reload(): that would send a form again
</script>

<section class="app-notice lk-float" aria-label={copy.title} data-notice={kind}>
  <p role="status">{said}</p>
  <div>
    {#if kind === 'update'}<button type="button" class="go" onclick={refresh}>{warned ? SYSTEM_RESILIENCE.updateBar.anyway : SYSTEM_RESILIENCE.updateBar.action}</button>
    {:else if kind === 'install'}<a class="go" href="/welcome/install" onclick={(e) => { if (hold()) e.preventDefault(); else close(true); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.installBar.action}</a>
    {:else if kind === 'battery'}<a class="go" href="/settings/low-battery" onclick={(e) => { if (hold()) e.preventDefault(); else close(true); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.batteryBar.action}</a>
      <button type="button" onclick={() => { neverAgain(); close(); }}>{SYSTEM_RESILIENCE.batteryBar.never}</button>
    {:else if kind === 'back'}{#if who?.news}<a class="go" href="/?screen=notifs" onclick={(e) => { if (hold()) e.preventDefault(); else close(true); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.backBar.action}</a>{/if}
    {:else if kind === 'pin'}<a class="go" href="/lock/pin" onclick={(e) => { if (hold()) e.preventDefault(); else close(true); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.pinBar.action}</a>
    {:else if kind === 'leaving'}<a class="go" href="/settings/keep-account" onclick={(e) => { if (hold()) e.preventDefault(); else close(true); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.leavingBar.action}</a>
    {:else if kind === 'pictureLost'}<a class="go" href="/profile/avatar" onclick={(e) => { if (hold()) e.preventDefault(); else close(true); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.pictureLostBar.action}</a>
    {:else if kind === 'cleared'}<a class="go" href="/system/storage-cleared" onclick={(e) => { if (hold()) e.preventDefault(); else close(); }} data-sveltekit-reload>{warned ? SYSTEM_RESILIENCE.clearedBar.anyway : SYSTEM_RESILIENCE.clearedBar.action}</a>{/if}
    <button type="button" onclick={() => close()}>{copy.later}</button>
  </div>
</section>

<style>
  .app-notice { position: fixed; z-index: 40; left: 12px; right: 12px; bottom: calc(96px + env(safe-area-inset-bottom, 0px)); max-width: 440px; max-height: calc(100dvh - 180px); overflow-y: auto; margin: 0 auto; padding: 12px 16px; border: 1px solid var(--t-line); border-radius: 3px; background: var(--t-surface); color: var(--t-text); }
  p { margin: 0; font-size: calc(15px * var(--access-text, 1)); line-height: 1.45; }
  div { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .go, button { min-height: 48px; min-width: 48px; padding: 0; display: inline-flex; align-items: center; border: 0; background: none; color: inherit; font: inherit; font-size: calc(15px * var(--access-text, 1)); text-decoration: underline; cursor: pointer; }
  .go { font-weight: 700; }
  :global(body:has(.phone:is([data-screen="help"], [data-screen="crisis"], [data-screen="landing"], [data-screen="popia"], [data-screen="consent"], [data-host="codes"]))) .app-notice, :global(body:has([data-plain], ol.codes)) .app-notice { display: none; }
  /* F29: the home-screen offer shows on Home only, and never over an open sheet or a message */
  :global(body:not(:has(.phone[data-screen="home"]))) .app-notice[data-notice='install'] { display: none; }
  :global(body:not(:has(.phone[data-screen="home"]))) .app-notice:is([data-notice='pin'], [data-notice='back']) { display: none; }
  :global(body:has(.phone [aria-modal="true"])) .app-notice:is([data-notice='pin'], [data-notice='back']) { display: none; }
  :global(body:has(.phone [data-host-screen])) .app-notice:is([data-notice='pin'], [data-notice='back']) { display: none; }
  :global(body:has(.mode-sheet)) .app-notice { display: none; } /* F44: never over what a switch gives and takes */
  :global(body:has(.phone [aria-modal="true"])) .app-notice[data-notice='battery'] { display: none; }
  :global(body:has(.phone [data-host-screen])) .app-notice[data-notice='battery'] { display: none; }
  :global(body:has(.phone [aria-modal="true"])) .app-notice[data-notice='install'] { display: none; } /* rules of their own: Firefox missed the change when they were one nested rule */
  :global(body:has(.phone [data-host-screen])) .app-notice[data-notice='install'] { display: none; }
</style>
