<!-- MS-27 Neutral lock-screen preview (first drafted by Gemini, batch 08; recovered 22 Dec 2026, G36). The line is the one
     the server is bound to (config/notifications.v0.json lockScreenLine). F392: sent only to a man who turned it on. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import cfg from '../../../../config/notifications.v0.json';
</script>

<svelte:head><title>Lock-screen preview · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lock" data-screen-code="MS-27">
    <h1>What a lock screen would show</h1>
    <p class="lede"><strong>MCSA sends nothing to your lock screen unless you turn it on.</strong> This is all it will ever say:</p>
    <section class="card" aria-label="Example of a lock-screen message">
      <p class="top"><Icon name="lock" size={18} /><span>Example</span></p>
      <p class="line" data-lock-line>{cfg.lockScreenLine}</p>
    </section>
    <p>No names, no rooms and nothing about what you wrote.</p>
    <p><a class="back" href="/settings/notifications">Back to Notifications</a></p>
  </main>
</LookPage>

<style>
  .lock { display: flex; flex-direction: column; gap: var(--rel-md); }
  .card { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .card p { margin: 0; }
  .top { display: flex; align-items: center; gap: 8px; color: var(--t-muted); }
  .card .line { margin-top: 8px; font-weight: 700; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
