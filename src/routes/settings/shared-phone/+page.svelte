<!-- ST-22 Shared phone check-up (first drafted by Gemini, batch 11; recovered 22 Dec 2026, G36). Each row says what is true on
     this phone now. No "all done" line: the PIN is not asked for yet, and quick exit and leave-no-trace are not
     built, so the page never tells a man his phone is safe to share. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { readStoredPin } from '$lib/pin-lock.js';
  import { look } from '$lib/look/mode.svelte.js';

  let mounted = $state(false);
  let pin = $state(false);
  let soundOn = $state(false); // the saved switch only: this page must not be able to play a sound (sound-gate.test.ts)
  onMount(() => {
    pin = Boolean(readStoredPin());
    try { soundOn = localStorage.getItem('mcsa.sound.v1') === 'on'; } catch { /* storage blocked: sounds are off too */ }
    mounted = true;
  });

  const rows = $derived([
    { id: 'logout', title: 'Log out when you are done', now: 'It removes your journal, goals, safety plan, unsent words and settings from this phone. The help numbers stay.', href: '/?screen=settings' },
    // F147: what box-drafts.js keeps, and the risk the operator accepted on 25 Dec 2026
    { id: 'unsent', title: 'Words you have not sent, and unsaved profile picks', now: 'Kept on this phone, encrypted, until you send or save them, clear them or log out. If your sign-in ends by itself and there is no signal, the next person could still see them. A question to a professional is never kept.', href: '/?screen=settings' },
    { id: 'waits', title: 'What is still waiting to go', now: 'What you sent with no signal stays here, encrypted, until it goes or you log out. The same person has to be signed in for it to go.', href: '/settings/waiting' },
    { id: 'forms', title: 'Lessons and listings you write', now: 'If you are a professional or a partner, what you typed and did not save stays here, encrypted, until it is saved or you log out. If your sign-in ends by itself, the next person could still see it.' },
    { id: 'lists', title: 'Lists you last saw', now: 'Your men if you are a grootman, your bookings, events and partners stay here, encrypted, until you log out, for when there is no signal. If your sign-in ends by itself and there is no signal, the next person could still see them.', href: '/settings/kept' },
    { id: 'sound', title: 'Sounds', now: soundOn && look.mode === 'best' ? 'On. Someone near you could hear the app.' : 'Off.', href: '/?screen=settings' },
    { id: 'lock', title: 'Lock screen', now: 'Empty, unless you turned on "Tell me on my phone". Then it says one line, with no name and no reason.', href: '/settings/reminders' },
    { id: 'icon', title: 'App icon', now: 'The name under the usual one says MCSA. There is a plain one.', href: '/settings/icon' },
    { id: 'files', title: 'Files you save', now: 'Your data file and a journal export stay on the phone after you log out. Delete them yourself.', href: '/settings/download-data' },
    { id: 'pin', title: 'App PIN', now: `${pin ? 'Set, but not working yet' : 'Not set, and not working yet'}: MCSA doesn't ask for it when it opens.`, href: '/lock/pin' }
  ]);
</script>

<svelte:head><title>Shared phone check-up · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="shared" data-screen-code="ST-22" data-state={mounted ? 'ok' : 'loading'}>
    <h1>Shared phone check-up</h1>
    <p class="lede">For when someone else uses or unlocks this phone. <strong>Logging out is what protects you today.</strong></p>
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
  .panel { list-style: none; margin: 0; padding: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  li { border-top: 1px solid var(--t-line); }
  li:first-child { border-top: 0; }
  .panel .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; padding: 12px 16px; color: var(--t-text); text-decoration: none; }
  .panel .row :global(svg) { flex: none; }
  .row span { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .row small { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .small { color: var(--t-muted); margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
