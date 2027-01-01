<svelte:options css="injected" />
<!-- F330: stands where a professional's screen would, while there is nothing true to show on it: one line, and the way on. -->
<script>
  import { STOP } from '$lib/pro-joining.js';
  /** @type {{ v: { popiaOk?: boolean, goPro: () => void, goPopiaPro: () => void, goProStatus?: () => void, goHome: () => void }, stop: 'wait' | 'none' | 'down' | 'other' | 'unverified', title: string }} */
  let { v, stop, title } = $props();
</script>

<div class="lk-scroll stop" data-pro-stop={stop}>
  <div class="lk-title" role="heading" aria-level="1">{title}</div>
  <p role="status">{STOP[stop]}</p>
  {#if stop === 'none'}<button class="lk-btn wide" data-action="proJoin" onclick={v.popiaOk ? v.goPro : v.goPopiaPro}>Go back to joining</button>
  {:else if stop === 'unverified'}<button class="lk-btn wide" data-action="proStatus" onclick={v.goProStatus}>See how far you are</button>
  {:else if stop === 'other'}<button class="lk-btn wide" data-action="goHome" onclick={v.goHome}>Go to Home</button>
  {:else if stop === 'down'}<button class="lk-btn wide" data-action="proAgain" onclick={() => location.reload()}>Try again</button>{/if}
  <a class="help" href="/help" data-sveltekit-reload>Get help now</a>
</div>

<style>
  .stop { display: flex; flex-direction: column; align-items: flex-start; gap: 18px; padding: 72px 20px 40px; }
  .stop p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; }
  .help { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-weight: 600; font-size: calc(15px * var(--lk-a)); }
</style>
