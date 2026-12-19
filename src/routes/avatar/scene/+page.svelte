<!-- ON-13 Pick your scene (Gemini batch 03 part 3, reviewed 19 Dec 2026). Ten backdrops drawn from the look tokens only
     (flat fills, no gradients, no image data). The scene is kept on this phone only: no server field exists for it, and
     the page says so. The mood-colour line was removed: the mood ring is an open operator question (CLAUDE.md appendix
     3). The picture comes from the link (?avatar=N, set by ON-12). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import {
    AVATAR_FLOW_CONFIG,
    AVATAR_PRESETS,
    AVATAR_SCENES,
    SCENE_CHOICE_KEY,
    validateAvatarSelection,
    validateSceneSelection
  } from '$lib/avatar-flow.js';

  const copy = AVATAR_FLOW_CONFIG.on13;
  const fromProfile = $derived(page.url.searchParams.get('from') === 'profile');
  const avatar = $derived(validateAvatarSelection(page.url.searchParams.get('avatar')) ?? AVATAR_PRESETS[0]);
  const savedToProfile = $derived(page.url.searchParams.get('saved') === '1');

  let sceneId = $state(AVATAR_SCENES[0].id);
  let keepFailed = $state(false);
  const scene = $derived(validateSceneSelection(sceneId) ?? AVATAR_SCENES[0]);

  onMount(() => {
    try {
      const storedScene = validateSceneSelection(localStorage.getItem(SCENE_CHOICE_KEY));
      if (storedScene) sceneId = storedScene.id;
    } catch {
      // storage blocked (private browsing): the default scene shows
    }
  });

  async function saveScene() {
    keepFailed = false;
    try {
      localStorage.setItem(SCENE_CHOICE_KEY, scene.id);
    } catch {
      keepFailed = true;
      return;
    }
    await goto(fromProfile ? '/?screen=profile' : '/?screen=home');
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="scene-page" data-screen-code="ON-13" data-scene={scene.id}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="stage" data-backdrop={scene.id} aria-live="polite">
      <img src={avatar.src} alt={avatar.alt} width="104" height="104" />
      <p class="stage-name">{scene.name}</p>
      <p class="stage-desc">{scene.desc}</p>
    </section>

    {#if savedToProfile}
      <p class="mood-note" role="status">
        <span class="ni" aria-hidden="true"><Icon name="circle-check" size={18}/></span>
        <span>Your picture is saved to your profile.</span>
      </p>
    {/if}

    <div class="scenes" role="radiogroup" aria-label="10 background scenes">
      {#each AVATAR_SCENES as s (s.id)}
        <button
          type="button"
          class="scene-btn"
          role="radio"
          aria-checked={sceneId === s.id}
          data-scene-opt={s.id}
          onclick={() => (sceneId = s.id)}
        >
          <span class="swatch" data-backdrop={s.id} aria-hidden="true"></span>
          <span class="stxt">
            <strong>{s.name}</strong>
            <small>{s.desc}</small>
          </span>
        </button>
      {/each}
    </div>

    <button type="button" class="lk-btn wide" data-action="on13.next" onclick={saveScene}>
      {copy.nextLabel}
    </button>
    {#if keepFailed}
      <p class="err" role="alert">This browser won't keep anything on the phone (private browsing can do this), so the scene was not kept.</p>
    {/if}

    <p class="small"><a href="/avatar/gallery">Change portrait</a></p>
  </main>
</LookPage>

<style>
  .scene-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .stage { padding: 24px 16px; border-radius: var(--lk-radius-card); box-shadow: var(--lk-lift); display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; color: var(--t-text); }
  .stage img { width: 104px; height: 104px; border-radius: 50%; object-fit: cover; box-shadow: var(--lk-lift-hi); background: var(--t-surface); }
  .stage-name { margin: 4px 0 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); }
  .stage-desc { margin: 0; font-size: calc(14px * var(--lk-a)); color: var(--t-text); }
  .mood-note { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-text); }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .scenes { display: grid; grid-template-columns: 1fr; gap: 8px; }
  .scene-btn { min-height: 56px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); display: flex; align-items: center; gap: 12px; text-align: left; cursor: pointer; font: inherit; }
  .scene-btn[aria-checked='true'] { box-shadow: inset 0 0 0 2.5px var(--w-ember), var(--lk-lift); background: var(--t-wash); }
  .swatch { width: 38px; height: 38px; flex: none; border-radius: var(--lk-radius-btn); box-shadow: inset 0 0 0 1px var(--lk-hair); }
  .stxt { display: flex; flex-direction: column; gap: 2px; }
  .stxt strong { font-size: calc(15px * var(--lk-a)); }
  .stxt small { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }

  .err { margin: 0; padding: 10px 12px; border-left: 3px solid var(--w-ember); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }

  /* ten backdrops, flat fills from the look tokens only (no gradients, no colour values: CLAUDE.md §2 visual) */
  [data-backdrop='campfire'] { background: color-mix(in srgb, var(--w-ember) 24%, var(--t-surface)); }
  [data-backdrop='table-mountain'] { background: color-mix(in srgb, var(--t-accent) 16%, var(--t-surface)); }
  [data-backdrop='sunrise-stoep'] { background: color-mix(in srgb, var(--w-ember) 12%, var(--t-wash)); }
  [data-backdrop='night-shift'] { background: color-mix(in srgb, var(--t-text) 14%, var(--t-wash)); }
  [data-backdrop='kasi-street'] { background: color-mix(in srgb, var(--t-accent) 24%, var(--t-wash)); }
  [data-backdrop='coastal-mist'] { background: var(--t-page); }
  [data-backdrop='karoo-dusk'] { background: color-mix(in srgb, var(--t-muted) 20%, var(--t-surface)); }
  [data-backdrop='workshop'] { background: color-mix(in srgb, var(--t-line) 26%, var(--t-surface)); }
  [data-backdrop='stadium-lights'] { background: color-mix(in srgb, var(--t-text) 20%, var(--t-surface)); }
  [data-backdrop='plain-stone'] { background: var(--t-wash); }
</style>
