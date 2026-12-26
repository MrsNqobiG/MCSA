<!-- ON-22 Do-over vote card (layout first drafted by Gemini, batch 04; recovered 23 Dec 2026, G49). DEMO: a made-up man, and a yes
     that is never counted or sent. There is no "no" button, no count and no score. Report opens the app's real sheet; with no
     real man to report it says it cannot send. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { AVATAR_PRESETS } from '$lib/avatar-flow.js';

  const avatar = AVATAR_PRESETS[2];
  let yes = $state(false);
  let open = $state(false);
</script>

<svelte:head><title>Do-over vote · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="vote" data-screen-code="ON-22">
    <p class="lk-label demo-chip" role="note">DEMO DATA — a made-up man</p>
    <h1>Give him a do-over?</h1>
    <p class="lede">Do-overs aren't working yet. This is what you would see when a brother asks.</p>
    <article class="panel">
      <img src={avatar.src} alt={avatar.alt} width="88" height="88" />
      <p><strong>@Member002_demo wants a new look. Give him a do-over?</strong></p>
      <button type="button" class="lk-btn wide" aria-pressed={yes} onclick={() => (yes = !yes)}>Yes, do-over (demo)</button>
      <p role="status">{yes ? 'Demo only: your yes was not counted or sent.' : ''}</p>
      <button type="button" class="lk-btn ghost wide" onclick={() => (open = true)}>Report</button>
    </article>
    <p>He'd need three yes votes in 7 days. There is no "no" button: if you'd rather not, just move on. The plan is that he never sees who said yes, and voting earns you nothing.</p>
    <p><a class="back" href="/avatar/do-over">Back to do-overs</a></p>
  </main>
</LookPage>

<ReportSheet bind:open kind="member" targetHandle="Member002_demo" />

<style>
  .vote { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  img { border-radius: 50%; }
</style>
