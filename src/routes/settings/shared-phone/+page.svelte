<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ST-22 Shared phone check-up (first drafted by Gemini, batch 11; recovered 22 Dec 2026, G36). Each row says what is true on
     this phone now. No "all done" line: quick exit and leave-no-trace are not
     built, so the page never tells a man his phone is safe to share. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { readStoredPin } from '$lib/pin-lock.js';
  import { iconPicked } from '$lib/app-icon.js';
  import { look } from '$lib/look/mode.svelte.js';

  let mounted = $state(false);
  let pin = $state(false), icon = $state('mcsa');
  let soundOn = $state(false); // the saved switch only: this page must not be able to play a sound (sound-gate.test.ts)
  onMount(() => {
    pin = Boolean(readStoredPin()); icon = iconPicked();
    try { soundOn = localStorage.getItem('mcsa.sound.v1') === 'on'; } catch { /* storage blocked: sounds are off too */ }
    mounted = true;
  });

  const rows = $derived([
    { id: 'logout', title: 'Log out when you are done', now: 'It removes your journal, goals and settings from this phone. The help numbers stay.', href: '/?screen=settings' },
    { id: 'sound', title: 'Sounds', now: soundOn && look.mode === 'best' ? 'On. Someone near you could hear the app.' : 'Off.', href: '/?screen=settings' },
    { id: 'lock', title: 'Lock screen', now: 'Nothing is sent there today.', href: '/messages/lock-preview' },
    { id: 'files', title: 'Files you save', now: 'Your data file and a journal export stay on the phone after you log out. Delete them yourself.', href: '/settings/download-data' },
    { id: 'pin', title: 'App PIN', now: pin ? 'On. MCSA asks for it when it opens, and after a minute away.' : 'Off. Anyone who opens MCSA on this phone sees what you see.', href: '/lock/pin' },
    { id: 'icon', title: 'Name and icon', now: icon === 'plain' ? 'You picked Notes. It counts from the next time you add the app to your home screen.' : 'MCSA. You can have it called Notes instead.', href: '/settings/app-icon' }
  ]);
</script>

<svelte:head><title>Shared phone check-up · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="shared lk-open" data-screen-code="ST-22" data-state={mounted ? 'ok' : 'loading'}>
    <h1>Shared phone check-up</h1>
    <p class="lede">For when someone else uses or unlocks this phone. <strong>Logging out protects you most.</strong> A PIN helps in between.</p>
    {#if mounted}
      <ul class="panel" aria-label="This phone now">
        {#each rows as r (r.id)}
          <li><a class="row" href={r.href} data-row={r.id}><span><b>{r.title}</b><small>{r.now}</small></span><Icon name="chevron" size={18} /></a></li>
        {/each}
      </ul>
    {:else}<p role="status">Checking this phone…</p>{/if}
    <p>MCSA can't block screenshots, and anyone holding your unlocked phone can open your browser.</p>
    <p class="small">Not available yet: quick exit, and an app that leaves no trace.</p>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .shared { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { list-style: none; margin: 0; padding: 0; border-block: 1px solid var(--lk-hair); }
  li { border-top: 1px solid var(--lk-hair); }
  li:first-child { border-top: 0; }
  .panel .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; padding: 12px 0; color: var(--t-text); text-decoration: none; }
  .panel .row :global(svg) { flex: none; }
  .row span { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .row small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
