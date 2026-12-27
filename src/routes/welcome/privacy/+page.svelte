<!-- ON-09 Privacy on this phone (L1103): after ON-29, before the tour. The PIN is offered here once, and never again (Δ066).
     Quick exit belongs here too and is not built: it is the Crisis builder's. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { on09 as copy } from '../../../../config/phone-privacy.v0.json';
  import { pinOffered, readStoredPin } from '$lib/pin-lock.js';

  let pin = $state(false);
  onMount(() => { pin = Boolean(readStoredPin()); pinOffered(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="ON-09" data-pin={pin}>
    <h1>{pin ? copy.onTitle : copy.title}</h1>
    <p class="lede">{pin ? copy.onNote : copy.lead}</p>
    {#if !pin}<a class="lk-btn ghost wide" href="/lock/pin?next=/welcome/tour">{copy.setLabel}</a>{/if}
    <a class="lk-btn wide" href="/welcome/tour">{copy.nextLabel}</a>
    {#if !pin}<p class="later">{copy.laterNote}</p>{/if}
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .later { margin: 0; color: var(--t-muted); }
</style>
