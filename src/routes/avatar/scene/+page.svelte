<!-- G119 (docs/design/fire-2026-12-25; operator, 26 Dec: "Please use your discernment ... what to keep a card on"): the picture he makes and the scenes he picks from keep their cards -->
<!-- ON-13 Pick your scene (Gemini batch 03 part 3, reviewed 19 Dec 2026). Ten backdrops drawn from the look tokens only
     (flat fills, no gradients, no image data; look.css). F26: saved to his account and shown behind his avatar on his
     profile; before he joins it waits on this phone, and the page says so. The mood-colour line was removed: the mood ring is an open operator question (CLAUDE.md appendix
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
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';
  import { send } from '$lib/recovered-client';

  const copy = AVATAR_FLOW_CONFIG.on13;
  const from = $derived(page.url.searchParams.get('from'));
  const picked = $derived(validateAvatarSelection(page.url.searchParams.get('avatar')));
  const savedToProfile = $derived(page.url.searchParams.get('saved') === '1');

  let sceneId = $state(AVATAR_SCENES[0].id);
  let touched = $state(false);
  let him = $state<{ state: 'looking' | 'in' | 'out' | 'unknown'; src: string | null }>({ state: 'looking', src: null });
  let going = $state<'idle' | 'waiting' | 'done'>('idle');
  let problem = $state('');
  const scene = $derived(validateSceneSelection(sceneId) ?? AVATAR_SCENES[0]);
  const src = $derived(picked?.src ?? him.src ?? AVATAR_PRESETS[0].src);

  /** a scene picked before he joined, still on this phone */
  const onPhone = () => { try { return validateSceneSelection(localStorage.getItem(SCENE_CHOICE_KEY)); } catch { return null; } };
  async function look() {
    const me = await fetch('/api/me', { signal: AbortSignal.timeout(12_000) }).then((r) => r.json() as Promise<{ signedIn?: boolean; handle?: string; scene?: string | null; avatarRecipe?: Record<string, number> }>).catch(() => null);
    him = typeof me?.signedIn !== 'boolean' ? { state: 'unknown', src: null } : me.signedIn ? { state: 'in', src: presetSrc(me.avatarRecipe) ?? stockAvatar(me.handle ?? '') } : { state: 'out', src: null };
    const his = validateSceneSelection(me?.scene) ?? onPhone();
    if (his && !touched && sceneId === AVATAR_SCENES[0].id) sceneId = his.id; // F477: another one is a pick he made before this code arrived
  }
  onMount(() => { void look(); });

  /** Saves exactly the scene on the screen when he tapped. */
  async function saveScene() {
    if (going !== 'idle') return;
    problem = ''; going = 'waiting'; touched = true;
    const id = scene.id, stop = (why: string) => { going = 'idle'; problem = why; };
    if (him.state === 'looking' || him.state === 'unknown') await look();
    if (him.state === 'out') {
      try { localStorage.setItem(SCENE_CHOICE_KEY, id); } catch { return stop("This browser won't keep anything on the phone (private browsing can do this), so the scene was not kept."); }
    } else {
      const r = him.state === 'in' ? await send(fetch, 'POST', '/api/profile/scene', { scene: id }) : null;
      if (r && !r.ok && r.reason === 'signed_out') { him = { state: 'out', src: him.src }; return stop('Not saved: you have been signed out. Sign in again to save it to your account. Your pick is still here.'); }
      if (r && !r.ok && r.reason === 'rate_limited') return stop('Not saved: that is a lot of changes in a short time. Try again in a few minutes. Your pick is still here.');
      if (!r?.ok) return stop('Not saved. Check your signal and try again. Your pick is still here.');
      try { localStorage.removeItem(SCENE_CHOICE_KEY); } catch { /* storage blocked: nothing was kept */ }
    }
    going = 'done';
    await goto(from === 'avatar' ? '/profile/avatar' : from === 'profile' ? '/?screen=profile' : '/?screen=home');
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="scene-page lk-open" data-screen-code="ON-13" data-scene={scene.id}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="stage" data-backdrop={scene.id} aria-live="polite">
      <img {src} alt={picked?.alt ?? (him.src ? 'Your avatar' : AVATAR_PRESETS[0].alt)} width="104" height="104" />
      <p class="stage-name">{scene.name}</p>
      <p class="stage-desc">{scene.desc}</p>
    </section>

    {#if savedToProfile}
      <p class="mood-note" role="status">
        <span class="ni" aria-hidden="true"><Icon name="circle-check" size={18}/></span>
        <span>Your picture is saved to your profile.</span>
      </p>
    {/if}

    <fieldset class="scenes" disabled={going !== 'idle'}>
      <legend class="legend">10 background scenes</legend>
      {#each AVATAR_SCENES as s (s.id)}
        <label class="scene-btn" data-scene-opt={s.id}>
          <input type="radio" name="scene" value={s.id} bind:group={sceneId} onchange={() => { touched = true; }} />
          <span class="swatch" data-backdrop={s.id} aria-hidden="true"></span>
          <span class="stxt">
            <strong>{s.name}</strong>
            <small>{s.desc}</small>
          </span>
        </label>
      {/each}
    </fieldset>

    <p class="where" role="status">{him.state === 'out' ? copy.outNote : him.state === 'in' ? copy.keptNote : ''}</p>
    <button type="button" class="lk-btn wide" data-action="on13.next" aria-disabled={going !== 'idle'} onclick={saveScene}>{going === 'waiting' ? 'Saving…' : copy.nextLabel}</button>
    {#if problem}<p class="err" role="alert">{problem}</p>{/if}

    <p class="small"><a href="/avatar/gallery{from ? `?from=${from === 'avatar' ? 'avatar' : 'profile'}` : ''}">Change portrait</a></p>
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
  .legend { padding: 0; margin-bottom: 8px; font-weight: 700; font-size: calc(14px * var(--lk-a)); color: var(--t-text); }
  .scenes { margin: 0; padding: 0; border: 0; min-width: 0; display: grid; grid-template-columns: 1fr; gap: 8px; }
  .scene-btn { min-height: 56px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); display: flex; align-items: center; gap: 12px; text-align: left; cursor: pointer; font: inherit; }
  .scene-btn:has(input:checked) { box-shadow: inset 0 0 0 2.5px var(--w-ember), var(--lk-lift); background: var(--t-wash); }
  .scene-btn:focus-within { outline: 3px solid var(--t-text); outline-offset: 2px; }
  input { width: 24px; height: 24px; flex: none; margin: 0; accent-color: var(--w-ember); }
  .swatch { width: 38px; height: 38px; flex: none; border-radius: var(--lk-radius-btn); box-shadow: inset 0 0 0 1px var(--lk-hair); }
  .stxt { display: flex; flex-direction: column; gap: 2px; }
  .stxt strong { font-size: calc(15px * var(--lk-a)); }
  .stxt small { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }

  .where { margin: 0; min-height: 1.45em; font-size: calc(14px * var(--lk-a)); line-height: 1.45; color: var(--t-text); }
  .err { margin: 0; padding: 10px 12px; background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }

  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; font-weight: 700; text-decoration: underline; }
</style>
