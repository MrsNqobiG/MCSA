<!-- MJ-17 Post a win. F2 (22 Dec 2026): real, POST /api/wins; the wall shows it at once. Today it goes to the Wins wall: "my
     crew" joins this page with crews (Δ078). "Others can try this" is off until he ticks it (Δ163). No Man Power. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { Field, Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import walls from '../../../../config/walls.v0.json';
  import { refForContent } from '$lib/client-ref.js';
  import { whyNot } from '$lib/post-client';
  import { postWin } from '$lib/walls-client';

  const copy = CREWS_COMMUNITY.mj17;
  let value = $state('');
  let theme = $state('');
  let checked = $state(false);
  let error = $state('');
  let themeError = $state('');
  let sending = $state(false);
  const refFor = refForContent();

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (sending) return;
    const body = value.trim();
    error = body ? '' : 'Write your win first.';
    themeError = theme ? '' : 'Pick what it is about.';
    if (error || themeError) return;
    sending = true;
    const r = await postWin(fetch, { body, theme, othersCanTry: checked, clientRef: refFor(body, theme, checked) });
    if (r.ok) { await goto('/wins'); toast('Your win is on the wall.', { kind: 'done' }); return; }
    error = whyNot('Your win was not posted. It is still here.', r.reason);
    sending = false;
  }
  let mounted = $state(false); // early-tap guard: before this code runs, Post would reload the page and lose his words
  onMount(() => { mounted = true; if (page.state.winText) value = page.state.winText.slice(0, walls.wins.maxLength); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="post-win" data-screen-code="MJ-17">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    <form class="lk-form panel" onsubmit={submit} novalidate>
      <Field bind:value name="winLine" label={copy.lineLabel} hint={copy.lineHint} multiline maxlength={walls.wins.maxLength} error={error || undefined}/>
      <HeavyOffer text={value}/>
      <fieldset aria-describedby={themeError ? 'mj17-theme' : undefined}>
        <legend>What is it about?</legend>
        <div class="chips">
          {#each walls.wins.themes as t (t)}<button type="button" class="chip" aria-pressed={theme === t} onclick={() => { theme = t; themeError = ''; }}>{t}</button>{/each}
        </div>
        {#if themeError}<p id="mj17-theme" class="err" role="alert">{themeError}</p>{/if}
      </fieldset>
      <Toggle bind:checked label={copy.tryThisLabel} detail={copy.tryThisDetail}/>
      <p class="meta">Every signed-in man can read the Wins wall. It shows your handle.</p>
      <button type="submit" class="lk-btn wide" disabled={!mounted || sending}>{sending ? 'Posting…' : copy.submitLabel}</button>
      <a class="lk-btn ghost wide" href="/wins">Back to the Wins wall</a>
    </form>
  </main>
</LookPage>
<Toaster/>

<style>
  .post-win { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .meta, .err { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .err { margin-top: 8px; padding-left: 10px; border-left: 3px solid var(--w-ember); color: var(--t-text); font-weight: 600; }
</style>
