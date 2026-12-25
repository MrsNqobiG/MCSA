<!-- MJ-17 Post a win. F2 (22 Dec 2026): real, POST /api/wins; the wall shows it at once. F7: a man in a
     crew posts to his crew unless he picks the wall (Δ078); there it is a crew message. "Others can try this" is off until he ticks it (Δ163). No Man Power. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import KeptWords from '$lib/look/KeptWords.svelte';
  import HeavyOffer, { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import { Field, Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import walls from '../../../../config/walls.v0.json';
  import { refForContent } from '$lib/client-ref.js';
  import { whyNot } from '$lib/post-client';
  import { postWin } from '$lib/walls-client';
  import { crewWhyNot, loadMine, say, type CrewCard } from '$lib/crews-client';

  const copy = CREWS_COMMUNITY.mj17;
  let value = $state('');
  let keeper = $state<ReturnType<typeof KeptWords>>(); // F124: his unfinished words stay on his phone
  let theme = $state('');
  let checked = $state(false);
  let error = $state('');
  let themeError = $state('');
  let sending = $state(false);
  let crews = $state<CrewCard[]>([]);
  let to = $state<string | null>(null); // a crew's id, '' for the wall, null while we don't know if he has a crew
  let crewCheck = $state<'loading' | 'ok' | 'error'>('loading');
  async function findCrews() {
    crewCheck = 'loading';
    const m = await loadMine(fetch);
    if (m.state === 'ok') crews = m.crews;
    if (to === null && m.state !== 'error') to = m.state === 'ok' ? m.crews[0]?.id ?? '' : '';
    crewCheck = m.state === 'error' ? 'error' : 'ok';
  }
  const refFor = refForContent();

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (sending) return;
    const body = value.trim();
    error = body ? '' : 'Write your win first.';
    themeError = theme || to ? '' : 'Pick what it is about.';
    if (!error && !themeError && to === null) error = 'Pick who sees it first.';
    if (error || themeError) return;
    sending = true;
    if (to) {
      const c = await say(fetch, to, 'A win: ' + body, refFor(body, to));
      if (c.ok) { await keeper?.sent(); carryHelp(body); await goto('/crews/' + to); toast('Your win is in the crew chat.', { kind: 'done' }); return; }
      error = crewWhyNot('Your win was not posted. It is still here.', c.reason); sending = false; return;
    }
    const r = await postWin(fetch, { body, theme, othersCanTry: checked, clientRef: refFor(body, theme, checked) });
    if (r.ok) { await keeper?.sent(); carryHelp(body); await goto('/wins'); toast('Your win is on the wall.', { kind: 'done' }); return; }
    error = whyNot('Your win was not posted. It is still here.', r.reason);
    sending = false;
  }
  let mounted = $state(false); // early-tap guard: before this code runs, Post would reload the page and lose his words
  onMount(() => { void findCrews();
    mounted = true; if (page.state.winText) value = page.state.winText.slice(0, walls.wins.maxLength); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="post-win" data-screen-code="MJ-17">
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    <form class="lk-form panel" onsubmit={submit} novalidate>
      <Field bind:value name="winLine" label={copy.lineLabel} hint={copy.lineHint} multiline maxlength={walls.wins.maxLength} error={error || undefined}/>
      <KeptWords bind:this={keeper} bind:value box="win" max={walls.wins.maxLength}/>
      <HeavyOffer text={value}/>
      {#if crews.length || crewCheck === 'error'}
        <fieldset><legend>Who sees it?</legend><div class="chips">
          {#each crews as c (c.id)}<button type="button" class="chip" aria-pressed={to === c.id} onclick={() => { to = c.id; themeError = ''; }}>{c.name}</button>{/each}
          <button type="button" class="chip" aria-pressed={to === ''} onclick={() => (to = '')}>Wins wall</button>
        </div>{#if crewCheck === 'error'}<p class="err" role="alert">We couldn't check if you have a crew.</p><button type="button" class="chip" onclick={findCrews}>Try again</button>{/if}</fieldset>
      {/if}
      {#if !to}<fieldset disabled={!mounted} aria-describedby={themeError ? 'mj17-theme' : undefined}>
        <legend>What is it about?</legend>
        <div class="chips">
          {#each walls.wins.themes as t (t)}<button type="button" class="chip" aria-pressed={theme === t} onclick={() => { theme = t; themeError = ''; }}>{t}</button>{/each}
        </div>
        {#if themeError}<p id="mj17-theme" class="err" role="alert">{themeError}</p>{/if}
      </fieldset>
      <Toggle bind:checked label={copy.tryThisLabel} detail={copy.tryThisDetail}/>{/if}
      {#if to !== null}<p class="meta">{to ? 'The men in this crew see it.' : 'Every signed-in man can read the Wins wall. It shows your handle.'}</p>{/if}
      <button type="submit" class="lk-btn wide" disabled={!mounted || sending || (to === null && crewCheck === 'loading')}>{sending ? 'Posting…' : copy.submitLabel}</button>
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
  .err { margin-top: 8px; color: var(--t-text); font-weight: 600; }
</style>
