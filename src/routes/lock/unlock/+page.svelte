<!-- N4 "Lock it now". The unlock screen itself is the cover (static/theme-boot.js, src/lib/PinPad.svelte): it stands over whatever page he
     opens. This address is where he locks MCSA by hand and tries his PIN. G119: open, without cards. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { readStoredPin } from '$lib/pin-lock.js';

  const copy = ONBOARDING_P2.n4;
  let pin = $state(false), mounted = $state(false);
  onMount(() => { pin = Boolean(readStoredPin()); mounted = true; });
  const lockNow = async () => { const m = await import('$lib/pin-gate.svelte.js'); m.watch(); m.lock(); };
</script>

<svelte:head><title>Lock MCSA · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="unlock lk-open" data-screen-code="N4">
    <h1>Lock MCSA</h1>
    {#if mounted && !pin}
      <p role="status">{copy.noPinSetNote}</p>
      <a class="lk-btn wide" href="/lock/pin">Set a PIN</a>
    {:else}
      <p>{copy.openNote}</p>
      <button type="button" class="lk-btn wide" disabled={!mounted} onclick={lockNow}>Lock it now</button>
      <a class="lk-btn ghost wide" href="/lock/pin">Change your PIN, or turn it off</a>
    {/if}
  </main>
</LookPage>

<style>
  .unlock { display: flex; flex-direction: column; gap: var(--rel-md); }
  .unlock p { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
</style>
