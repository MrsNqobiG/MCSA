<!-- MS-26 Notifications on his phone (first drafted by Gemini, batch 08; recovered 23 Dec 2026, G44). Nothing sends
     notifications yet, so there is no Allow button and the phone is never asked. It shows what the browser says now. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import cfg from '../../../../config/notifications.v0.json';

  const LINES = {
    default: 'Your phone has not been asked. It stays that way for now.',
    granted: 'Your browser already allows notifications from MCSA. We still send none.',
    denied: 'Your browser blocks notifications from MCSA. That is fine: we send none.',
    none: 'This browser can\'t show notifications for MCSA. On an iPhone, the app has to be on the home screen first.'
  };
  let now = $state<keyof typeof LINES | ''>('');
  onMount(() => { now = 'Notification' in window ? Notification.permission : 'none'; });
</script>

<svelte:head><title>Notifications on your phone · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="ask" data-screen-code="MS-26" data-permission={now}>
    <h1>Notifications on your phone</h1>
    <p class="lede"><strong>There is nothing to allow yet.</strong> MCSA can't send notifications to your phone. They wait for you inside the app.</p>
    <section aria-labelledby="ms26-now"><h2 id="ms26-now">On this phone now</h2><p role="status">{now ? LINES[now] : 'Checking…'}</p></section>
    <section aria-labelledby="ms26-later">
      <h2 id="ms26-later">If that changes</h2>
      <ul>
        <li>We will ask you first. It will be off until you say yes.</li>
        <li>Your lock screen will only ever say: “{cfg.lockScreenLine}”</li>
        <li>You will be able to say no and still use everything else.</li>
      </ul>
    </section>
    <p><a class="back" href="/settings/notifications">Choose which rooms can reach you</a></p>
    <p><a class="back" href="/messages/lock-preview">What a lock screen would show</a></p>
  </main>
</LookPage>

<style>
  .ask { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  h2 { margin: 0; font-size: calc(18px * var(--lk-a)); }
  section p { margin: 6px 0 0; }
  ul { margin: 6px 0 0; padding-left: 20px; }
  li { margin: 6px 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
