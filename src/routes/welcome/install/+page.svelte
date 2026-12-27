<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ON-01 Install prompt, X-32 merged here (Gemini batch 03, reviewed 19 Dec 2026). Uses the browser's own install
     prompt when it offers one, the iPhone steps on iPhone, and plain manual words otherwise. F29: "Not now" is kept on the phone (a date only); never
     blocks the landing or /help. ?state=installed, ?platform=ios and ?offline=1 show those states for checking. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';
  import { iconPicked } from '$lib/app-icon.js';
  import { notNow } from '$lib/install-offer';
  import { resolveInstallSurface } from '$lib/welcome-flow.js';

  interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  }

  const copy = ONBOARDING_CONFIG.on01;
  const queryState = $derived(page.url.searchParams.get('state') ?? '');
  const queryPlatform = $derived(page.url.searchParams.get('platform') ?? '');
  const queryOffline = $derived(page.url.searchParams.get('offline') === '1');

  let deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
  let detectedInstalled = $state(false);
  let detectedIos = $state(false);
  let detectedOffline = $state(false);
  let dismissed = $state(false);
  let installedNow = $state(false);
  let plain = $state(false); // ST-24: he picked the plain name and icon

  const surface = $derived(
    resolveInstallSurface({
      isInstalled: queryState === 'installed' || detectedInstalled || installedNow,
      isOffline: queryOffline || detectedOffline,
      isIos: queryPlatform === 'ios' || detectedIos,
      hasInstallPrompt: Boolean(deferredPrompt)
    })
  );

  onMount(() => {
    plain = iconPicked() === 'plain';
    detectedOffline = navigator.onLine === false;
    detectedInstalled = window.matchMedia?.('(display-mode: standalone)').matches === true;
    detectedIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  });

  async function runInstall() {
    if (!deferredPrompt) {
      toast(copy.manualNotice, { kind: 'info' });
      return;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null; // the browser lets a prompt be shown once
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') {
        installedNow = true;
        void navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear the help card when space runs low
        toast('MCSA is being added to your home screen.', { kind: 'done' });
      } else {
        notNow();
        toast(copy.dismissedNotice, { kind: 'info' });
      }
    } catch {
      toast(copy.manualNotice, { kind: 'info' });
    }
  }

  function dismissPrompt() {
    notNow();
    dismissed = true;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="install lk-open" data-screen-code="ON-01" data-install-state={surface}>
    <h1>{copy.title}</h1>

    {#if surface === 'installed'}
      <section class="panel" role="status">
        <p><strong>{copy.installedNotice}</strong></p>
        <a class="lk-btn wide" href="/" data-sveltekit-reload>Open MCSA</a>
      </section>
    {:else if surface === 'offline'}
      <section class="panel" role="status">
        <p>{copy.offlineNotice}</p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
      </section>
    {:else if dismissed}
      <section class="panel" role="status">
        <p><strong>{copy.dismissedNotice}</strong></p>
        <a class="lk-btn wide" href="/" data-sveltekit-reload>Continue to MCSA</a>
      </section>
    {:else}
      <section class="panel tile">
        <div class="app-tile" aria-hidden="true">
          <img src={plain ? '/icons/plain.svg' : '/icons/icon.svg'} alt="" width="56" height="56" />
        </div>
        <div class="tile-txt">
          <strong>{plain ? 'Notes' : "Men's Conference SA"}</strong>
          <p class="meta">{copy.whyLine}</p>
        </div>
      </section>
      <p class="small"><a href="/settings/app-icon">{plain ? 'Change the name and icon' : 'Someone might see it? Pick a plain name and icon'}</a></p>

      {#if surface === 'ios'}
        <section class="panel" role="note">
          <p>{copy.iosNotice}</p>
          <a class="lk-btn wide" href="/welcome/install/iphone" data-action="on01.iosGuide">
            {copy.iosGuideLabel}
          </a>
        </section>
        <button type="button" class="lk-btn ghost wide" data-action="on01.notNow" onclick={dismissPrompt}>{copy.notNowLabel}</button>
      {:else}
        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="on01.install" onclick={runInstall}>
            <Icon name="download" size={18}/> <span>{copy.installLabel}</span>
          </button>
          <button type="button" class="lk-btn ghost wide" data-action="on01.notNow" onclick={dismissPrompt}>
            {copy.notNowLabel}
          </button>
        </div>
        {#if surface === 'manual'}
          <p class="meta" role="note">{copy.manualNotice}</p>
        {/if}
      {/if}
    {/if}

    <p class="small"><a href="/" data-sveltekit-reload>Back to start</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .install { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .tile { flex-direction: row; align-items: center; gap: 14px; }
  .app-tile { width: 56px; height: 56px; flex: none; border-radius: var(--lk-radius-btn); overflow: hidden; }
  .tile-txt { display: flex; flex-direction: column; gap: 4px; font-size: calc(16px * var(--lk-a)); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; font-weight: 700; text-decoration: underline; }
</style>
