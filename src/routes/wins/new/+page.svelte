<!-- Batch 07 · MJ-17 Post a win [D].
     Built with LookPage and the kit (Field, Toggle, SubmitButton, Toaster, toast, Icon).
     Audience defaults to his crew (or Wins wall when ?crew=0, Δ078), changeable in place;
     "Others can try this" tick (Δ163), optional sticker, heavy-words pre-sort, zero Man Power.
     Reviewed 19 Dec: no win endpoint exists, so Post sends nothing; a win that never reaches the server also never reaches
     its lexicon pre-sort and review queue. The page is labelled demo and says nothing was posted, keeping his words. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { CREWS_COMMUNITY, defaultWinAudience, validateWinPost, type WinAudience } from '$lib/crews-community.js';

  const copy = CREWS_COMMUNITY.mj17;
  const micIconProps = { name: 'mic', size: 16 };
  const hasCrew = $derived(page.url.searchParams.get('crew') !== '0');

  let value = $state('');
  let theme = $state(copy.themes[0]);
  let audience: WinAudience = $state('crew');
  let hydratedCrew: boolean | null = null;
  let checked = $state(false);
  let sticker = $state('');
  let voiceNoticeVisible = $state(false);
  let errorText = $state('');
  let postedMessage = $state('');

  $effect(() => {
    if (hydratedCrew !== hasCrew) {
      hydratedCrew = hasCrew;
      audience = defaultWinAudience(hasCrew);
    }
  });

  const heavyWords = $derived(hasHeavyWordsInText(value));
  const fieldProps = $derived({
    name: 'winLine',
    label: copy.lineLabel,
    hint: copy.lineHint,
    multiline: true,
    maxlength: 280,
    required: true,
    error: errorText || undefined
  });
  const toggleProps = { label: copy.tryThisLabel, detail: copy.tryThisDetail };

  function handleVoiceClick() {
    voiceNoticeVisible = true;
    toast('Type or use your keyboard microphone — review your text before posting.', { kind: 'info' });
  }

  function handlePost(event: SubmitEvent) {
    event.preventDefault();
    errorText = '';
    const check = validateWinPost({
      text: value,
      theme,
      audience,
      hasCrew,
      othersCanTry: checked,
      sticker
    });
    if (!check.ok) {
      errorText =
        check.reason === 'too_long'
          ? 'Keep your win to one short line (under 280 characters).'
          : 'Write one line about your win before posting.';
      return;
    }
    postedMessage = `Demo only: nothing was posted to ${check.audience === 'crew' ? 'your crew' : 'the Wins wall'}. Your words are still in the box.`;
    toast('Demo only: nothing was posted.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="post-win" data-screen-code="MJ-17" data-audience={audience}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if postedMessage}
      <section class="panel" role="status" aria-live="polite" data-win-posted="true">
        <p class="body"><strong>{postedMessage}</strong></p>
        <div class="acts">
          <a class="lk-btn wide" href={audience === 'crew' ? '/crews' : '/wins'}>
            {audience === 'crew' ? 'Go to my crew' : 'Open Wins wall'}
          </a>
          <button type="button" class="lk-btn ghost wide" onclick={() => (postedMessage = '')}>
            Back to my words
          </button>
        </div>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handlePost} novalidate>
        <Field bind:value {...fieldProps}/>

        <button type="button" class="lk-btn sm ghost self-start" disabled={!mounted} onclick={handleVoiceClick}>
          <Icon {...micIconProps}/> <span>Voice input note</span>
        </button>
        {#if voiceNoticeVisible}
          <p class="meta" role="note">{copy.voiceNotice}</p>
        {/if}

        {#if heavyWords}
          <aside class="heavy-offer" data-plain="" aria-label="Help is available">
            <p>Those words sound heavy. Your win is not blocked — and real human help is one tap away.</p>
            <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
          </aside>
        {/if}

        <fieldset class="grp" disabled={!mounted}>
          <legend>Theme</legend>
          <div class="chips">
            {#each copy.themes as t (t)}
              <button type="button" class="chip" aria-pressed={theme === t} onclick={() => (theme = t)}>
                {t}
              </button>
            {/each}
          </div>
        </fieldset>

        <fieldset class="grp" disabled={!mounted}>
          <legend>Who sees this</legend>
          <div class="chips">
            {#if hasCrew}
              <button
                type="button"
                class="chip"
                data-pick-audience="crew"
                aria-pressed={audience === 'crew'}
                onclick={() => (audience = 'crew')}
              >
                My crew (default)
              </button>
            {/if}
            <button
              type="button"
              class="chip"
              data-pick-audience="wall"
              aria-pressed={audience === 'wall'}
              onclick={() => (audience = 'wall')}
            >
              Wins wall{hasCrew ? '' : ' (default)'}
            </button>
          </div>
        </fieldset>

        <Toggle bind:checked {...toggleProps} disabled={!mounted}/>

        <fieldset class="grp" disabled={!mounted}>
          <legend>Sticker (optional)</legend>
          <div class="chips">
            {#each copy.stickers as st (st)}
              <button
                type="button"
                class="chip"
                aria-pressed={sticker === st}
                onclick={() => (sticker = sticker === st ? '' : st)}
              >
                {st}
              </button>
            {/each}
          </div>
        </fieldset>

        <button type="submit" class="lk-btn wide" disabled={!mounted}>{copy.submitLabel}</button>
        <a class="lk-btn ghost wide" href="/wins">Back to Wins wall</a>
      </form>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .post-win { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  .self-start { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
