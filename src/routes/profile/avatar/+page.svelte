<!-- PF-02 My avatar. F3 (22 Dec 2026): his own saved picture at the three sizes the app uses. F26: his scene behind it. A generated picture and
     do-overs are not built (they need the picture service, a §12.2 stop).
     G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { PROFILE_SETTINGS } from '$lib/profile-settings.js';
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';
  import { loadPublicFace } from '$lib/progress-client';

  const copy = PROFILE_SETTINGS.pf02;
  let got = $state<Awaited<ReturnType<typeof loadPublicFace>> | null>(null);
  async function load() { got = null; got = await loadPublicFace(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="PF-02" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      {@const src = presetSrc(got.face.avatarRecipe) ?? stockAvatar(got.face.handle)}
      <section class="panel sizes" data-backdrop={got.face.scene} data-chosen={presetSrc(got.face.avatarRecipe) !== null}>
        {#each [['Feed', 40], ['Room', 56], ['Profile', 104]] as [label, size] (label)}<figure><img {src} alt={label === 'Profile' ? 'Your avatar' : ''} width={size} height={size}/><figcaption>{label}</figcaption></figure>{/each}
      </section>
      {#if !presetSrc(got.face.avatarRecipe)}<p class="meta">You haven't picked one yet, so the app shows this.</p>{/if}
      <a class="lk-btn wide" href="/?screen=avatar">{presetSrc(got.face.avatarRecipe) ? 'Change my avatar' : 'Pick my avatar'}</a>
      <a class="lk-btn ghost wide" href="/avatar/scene?from=avatar">{got.face.scene ? 'Change my scene' : 'Pick a scene'}</a>
      <a class="quiet" href="/avatar/gallery?from=avatar">Pick a ready-made one</a>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your avatar" retry={load}/>
    {/if}
    <a class="quiet" href="/avatar/do-over" data-do-over-link>Ask the brothers for a do-over (demo)</a>
    <a class="quiet" href="/?screen=profile">Back to my profile</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px 0; display: flex; flex-direction: column; gap: 10px; }
  .panel[data-backdrop] { padding-inline: 16px; border-radius: var(--lk-radius-card); } /* his own scene is a picture, so it keeps its edges */
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  .sizes { flex-direction: row; align-items: flex-end; justify-content: space-around; }
  figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: calc(13.5px * var(--lk-a)); }
  img { border-radius: 50%; }
</style>
