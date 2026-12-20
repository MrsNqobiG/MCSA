<!-- ON-12 Ready-made avatars (Gemini batch 03 part 3, reviewed 19 Dec 2026). The 40 pre-made first-party portraits,
     each with its written description; a numbered placeholder if a picture fails to load; tone and style filters.
     "This is me" saves only the picture's number to his profile through the existing route (POST /api/profile/avatar,
     10 s timeout), says plainly if he is signed out or the save failed, then goes on to ON-13 with the choice in the
     link. Placeholder art (CLAUDE.md appendix 7). -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field } from '$lib/look/kit/index.js';
  import {
    AVATAR_FLOW_CONFIG,
    AVATAR_PRESETS,
    filterAvatarPresets,
    saveAvatarChoice,
    type SkinToneGroup
  } from '$lib/avatar-flow.js';

  const copy = AVATAR_FLOW_CONFIG.on12;

  let tone = $state<SkinToneGroup>('all');
  let query = $state('');
  let selectedNum = $state(AVATAR_PRESETS[0].n);
  let brokenNums = $state<number[]>([]);

  const filtered = $derived(filterAvatarPresets(AVATAR_PRESETS, { tone, query }));
  const hasFilters = $derived(tone !== 'all' || query.trim().length > 0);

  function clearFilters() {
    tone = 'all';
    query = '';
  }

  function markBroken(n: number) {
    if (!brokenNums.includes(n)) brokenNums = [...brokenNums, n];
  }

  // F4 (screens fix, 20 Dec): no handler on the <img> itself. Svelte renders an image's onerror, and even a use: action on
  // it, into the server HTML as inline onload/onerror attributes, which the CSP (script-src 'self', no inline) blocks:
  // 40 violations, and an image that failed before hydration never showed its placeholder. The grid listens instead
  // (an image's error does not bubble, so it listens in the capture phase) and, once the page's code runs, also marks
  // any image that had already failed.
  function imageFallbacks(grid: HTMLElement) {
    const numOf = (img: HTMLImageElement) => Number(img.closest('[data-preset-n]')?.getAttribute('data-preset-n'));
    const onError = (e: Event) => { if (e.target instanceof HTMLImageElement) markBroken(numOf(e.target)); };
    grid.addEventListener('error', onError, true);
    for (const img of grid.querySelectorAll('img')) if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markBroken(numOf(img));
    return { destroy: () => grid.removeEventListener('error', onError, true) };
  }

  let saving = $state(false);
  let outcome = $state<'' | 'signed_out' | 'failed'>('');

  async function confirmSelection() {
    if (saving) return;
    saving = true;
    outcome = '';
    const result = await saveAvatarChoice(selectedNum);
    saving = false;
    if (result === 'saved') {
      await goto(`/avatar/scene?avatar=${selectedNum}&saved=1`);
      return;
    }
    outcome = result;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="gallery" data-screen-code="ON-12">
    <p class="lk-label demo-chip" role="note">Placeholder art</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <section class="panel" aria-label="Filter portraits">
      <Field bind:value={query} label={copy.searchLabel} maxlength={64} name="avatarQuery"/>

      <div class="tones" role="group" aria-label="Skin tone">
        {#each copy.tones as t (t.id)}
          <button
            type="button"
            class="chip"
            aria-pressed={tone === t.id}
            onclick={() => (tone = t.id as SkinToneGroup)}
          >
            {t.label}
          </button>
        {/each}
      </div>

      {#if hasFilters}
        <button type="button" class="lk-btn ghost wide" data-action="on12.clear" onclick={clearFilters}>
          {copy.clearLabel}
        </button>
      {/if}
    </section>

    {#if filtered.length === 0}
      <section class="panel">
        <EmptyState icon="smile" text={copy.emptyText}/>
        <button type="button" class="lk-btn ghost wide" onclick={clearFilters}>{copy.clearLabel}</button>
      </section>
    {:else}
      <div class="grid" role="radiogroup" aria-label="Ready-made portraits" use:imageFallbacks>
        {#each filtered as p (p.n)}
          <button
            type="button"
            class="tile"
            role="radio"
            aria-checked={selectedNum === p.n}
            data-preset-n={p.n}
            onclick={() => (selectedNum = p.n)}
          >
            {#if brokenNums.includes(p.n)}
              <span class="placeholder" aria-hidden="true">#{p.n}</span>
            {:else}
              <img
                src={p.src}
                alt={p.alt}
                width="76"
                height="76"
                loading="lazy"
              />
            {/if}
            <span class="num">
              #{p.n}
              {#if selectedNum === p.n}
                <Icon name="circle-check" size={14}/>
              {/if}
            </span>
          </button>
        {/each}
      </div>
    {/if}

    <button type="button" class="lk-btn wide" data-action="on12.confirm" disabled={saving} onclick={confirmSelection}>
      {saving ? copy.savingLabel : `${copy.confirmLabel} (Portrait #${selectedNum})`}
    </button>
    <p class="status" role="status" aria-live="polite">
      {#if outcome === 'signed_out'}{copy.signedOutNote}{:else if outcome === 'failed'}{copy.failedNote}{/if}
    </p>
    {#if outcome === 'signed_out'}
      <p class="small"><a href="/signin">Sign in</a> · <a href="/avatar/scene?avatar={selectedNum}">Carry on without saving</a></p>
    {/if}

    <p class="meta">{copy.tonesNote}</p>
    <p class="small"><a href="/?screen=avatar">Back to Describe your avatar</a></p>
  </main>
</LookPage>

<style>
  .gallery { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .tones { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 10px; }
  .tile { min-height: 112px; padding: 10px 8px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; cursor: pointer; font: inherit; }
  .tile[aria-checked='true'] { box-shadow: inset 0 0 0 2.5px var(--w-ember), var(--lk-lift); background: var(--t-wash); }
  .tile img { width: 68px; height: 68px; border-radius: 50%; object-fit: cover; background: var(--t-wash); }
  .placeholder { width: 68px; height: 68px; border-radius: 50%; background: var(--t-wash); color: var(--t-text); display: grid; place-items: center; font-weight: 700; font-size: calc(14px * var(--lk-a)); }
  .num { display: inline-flex; align-items: center; gap: 4px; font-size: calc(12.5px * var(--lk-a)); font-weight: 700; }
  .meta { margin: 0; font-size: calc(13px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .status { margin: 0; font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .small a { min-height: 48px; display: inline-flex; align-items: center; font-weight: 700; text-decoration: underline; }
</style>
