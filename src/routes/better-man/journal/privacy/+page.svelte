<!-- BM-13 · Journal privacy (first-use notice and privacy page) [D] (Screens List §3; Δ015). Reviewed and rebuilt from Gemini
     batch 13, 19 Dec 2026. Every line is a fact about the journal as built (config/journal.v0.json; journal-store.js;
     MockupApp wipeDevice → wipeAllPrivate at log-out). Removed on review: promises about features that do not exist
     (encrypted backup, a PIN) and a plain localStorage "seen" flag. A pro asking for entries (Δ015): F361. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { PRIVACY_NOTE, CHECK_NOTE, BACKUP_LINE } from '$lib/journal.js';
</script>

<svelte:head><title>Your journal is private · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="j-privacy lk-open" data-screen-code="BM-13">
  <h1>Your journal stays yours</h1>
  <section class="panel">
    <ul>
      <li>{PRIVACY_NOTE}</li>
      <li>A professional who works with you can ask for entries. You pick what to send, or say no. If what you send shows that you or somebody else is in serious danger, they may need to act. <a class="tap" href="/journal/send">See who asks, and stop it</a></li>
      <li>{CHECK_NOTE}</li>
      <li>{BACKUP_LINE}</li>
      <li>It has no PIN of its own. Anybody who opens MCSA on this phone while you are signed in can read it.</li>
      <li>There is no voice typing here: on most phones it sends your voice to another company.</li>
      <li>On most Android phones with MCSA installed, you can share words or a link from another app into your journal. They go into the box on this phone, not to MCSA, and nothing is saved until you tap Save.</li>
    </ul>
  </section>
  <a class="lk-btn wide" href="/journal">Got it: open my journal</a>
</main>
</LookPage>

<style>
  .j-privacy { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { margin: 0; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  li a { color: inherit; text-decoration: underline; }
  .tap { min-height: 48px; display: inline-flex; align-items: center; }
</style>
