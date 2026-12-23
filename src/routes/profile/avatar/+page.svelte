<!-- Batch 09 · PF-02 My avatar [D] (reviewed 19 Dec 2026). A three-size preview (feed, Fireside, profile) of a portrait.
     DEMO ONLY: the portrait is the first ready-made preset from $lib/avatar-flow.js (another group's file), not his own
     saved avatar. Review: the do-over and "live generation paused" states (URL-driven, no backend), the "40 portraits"
     and Man Power claims, and links to other groups' avatar routes were removed; changing the avatar goes to the app's
     own avatar screen. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { AVATAR_PRESETS } from '$lib/avatar-flow.js';
  import { PROFILE_SETTINGS } from '$lib/profile-settings.js';

  const copy = PROFILE_SETTINGS.pf02;
  const current = AVATAR_PRESETS[0];
</script>

<svelte:head><title>{copy.title} · Profile</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="my-avatar" data-screen-code="PF-02">
    <p class="lk-label demo-chip" role="note">DEMO DATA — a sample portrait, not yours</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel" aria-label="Avatar at three sizes" data-three-sizes="true">
      <div class="sizes">
        <figure class="sz">
          <img src={current.src} alt={current.alt} width="36" height="36"/>
          <figcaption>Feed</figcaption>
        </figure>
        <figure class="sz">
          <img src={current.src} alt="" width="56" height="56"/>
          <figcaption>Fireside</figcaption>
        </figure>
        <figure class="sz">
          <img src={current.src} alt="" width="96" height="96"/>
          <figcaption>Profile</figcaption>
        </figure>
      </div>
    </section>

    <nav class="acts" aria-label="Avatar actions">
      <a class="lk-btn wide" href="/?screen=avatar">Change my avatar</a>
      <a class="lk-btn ghost wide" href="/avatar/do-over" data-do-over-link>Ask the brothers for a do-over (demo)</a>
      <a class="lk-btn ghost wide" href="/?screen=profile">Back to my profile</a>
    </nav>
  </main>
</LookPage>

<style>
  .my-avatar { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .sizes { display: flex; align-items: flex-end; justify-content: space-around; gap: 12px; }
  .sz { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .sz img { border-radius: 50%; object-fit: cover; background: var(--t-wash); }
  .sz figcaption { font-size: calc(12.5px * var(--lk-a)); color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
