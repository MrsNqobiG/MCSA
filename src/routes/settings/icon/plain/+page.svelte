<!-- ST-24 (F396): adding MCSA under a plain name. hooks.server.ts gives this one page its own manifest, so the phone never reads the usual name here. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  type Offer = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
  let offer = $state<Offer | null>(null), here = $state(false), iphone = $state(false), said = $state('');
  onMount(() => {
    here = matchMedia('(display-mode: standalone)').matches; iphone = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const got = (e: Event) => { e.preventDefault(); offer = e as Offer; };
    addEventListener('beforeinstallprompt', got); return () => removeEventListener('beforeinstallprompt', got);
  });
  async function add() {
    const o = offer; offer = null; if (!o) return; // a browser lets one offer be used once
    try { await o.prompt(); said = (await o.userChoice).outcome === 'accepted' ? 'Your phone is adding it as My Week.' : 'Nothing was added. Open this page again if you change your mind.'; }
    catch { said = "Your browser didn't open its own question. Use its menu, as below."; }
  }
</script>

<svelte:head><title>My Week</title><link rel="apple-touch-icon" href="/icons/plain-apple-180.png" /><meta name="apple-mobile-web-app-title" content="My Week" /></svelte:head>
<HelpLink />
<LookPage>
  <main class="plain" data-screen-code="ST-24" data-offer={offer ? 'yes' : 'no'}>
    <h1>Add it as "My Week"</h1>
    <img src="/icons/plain-192.png" alt="Three pale lines on dark brown" width="72" height="72" />
    {#if here}<p><b>You are in the installed app now.</b> Open this page in your browser instead, or the phone can't add a second one.</p>{/if}
    <h2>Is MCSA on your home screen already?</h2>
    <p>Then take the old icon off first. <b>On an iPhone that deletes what is kept only on this phone:</b> your journal, your goals and your safety plan. On other phones it can happen too, if you say yes when it asks about your data.</p>
    <p>There is no backup yet, so save a copy of what you want to keep first.</p>
    <a class="lk-btn ghost" href="/settings/backup">Save a copy first</a>
    <h2>Add it</h2>
    {#if offer}<button type="button" class="lk-btn" onclick={add}>Add My Week</button>{/if}
    <p role="status">{said}</p>
    {#if iphone}<ol><li>Open this page in Safari.</li><li>Press the Share button.</li><li>Press Add to Home Screen. The name should say My Week.</li><li>Press Add.</li></ol>
    {:else}<ol><li>Open your browser's menu.</li><li>Press Install app, or Add to home screen.</li><li>Check that the name says My Week, then agree.</li></ol>{/if}
    <p>If it says MCSA, stop there and open this page again.</p>
    <a class="lk-btn ghost" href="/settings/icon">Back</a>
  </main>
</LookPage>

<style>
  .plain { display: flex; flex-direction: column; gap: 14px; }
  h1, h2, p { margin: 0; } h2 { font-size: calc(18px * var(--lk-a)); } p:empty { display: none; }
  img { border-radius: 16px; } ol { margin: 0; padding-left: 24px; } li { padding: 4px 0; }
</style>
