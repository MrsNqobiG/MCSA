<!-- ON-10 Making your avatar (wording first drafted by Gemini, batch 03; recovered 23 Dec 2026, G49). Nothing draws a picture yet: a
     picture maker needs the operator's and the lawyer's yes (§12.3, s72). So this page runs no wait and no progress. It says so,
     shows the words he will see later, and sends him to the pictures that exist. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  const LATER = [
    ['While it draws', 'Drawing you… You can cancel at any time.'],
    ['If it is slow', 'Taking a little longer than usual. Keep waiting, cancel, or pick a ready-made one.'],
    ['If it fails', "Couldn't draw your avatar. That try doesn't count. Try again, or pick a ready-made one."],
    ['If avatars are paused', 'Avatars are paused for now. Pick a ready-made one.']
  ];
</script>

<svelte:head><title>Making your avatar · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="making" data-screen-code="ON-10">
    <h1>Making your avatar</h1>
    <p class="lede">This isn't switched on yet. Nothing is being drawn, and nothing you describe is sent anywhere.</p>
    <a class="lk-btn wide" href="/avatar/pick">Describe him and see the closest</a>
    <a class="lk-btn ghost wide" href="/avatar/gallery">See all the ready-made ones</a>
    <section class="panel" aria-labelledby="on10-later">
      <h2 id="on10-later">What you'll see once it works</h2>
      <dl>{#each LATER as [when, words] (when)}<dt>{when}</dt><dd>{words}</dd>{/each}</dl>
    </section>
    <p><a class="back" href="/?screen=profile">Back to my profile</a></p>
  </main>
</LookPage>

<style>
  .making { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  dl { margin: 0; }
  dt { font-weight: 700; }
  dd { margin: 2px 0 14px; line-height: 1.5; }
</style>
