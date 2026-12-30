<!-- L2 (F245): one lesson by a professional, read aloud by the phone, with its sources; its goals can start a Plan (N115). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import { fillGoal, hasBlanks } from '$lib/goal-blanks';
  import { dayFromNow, FMT_DATE_TIME } from '$lib/sa-time';
  let { data } = $props();
  const l = $derived(data.l);
  let ready = $state(false), open = $state(''), number = $state(''), day = $state(''), aim = $state('');
  const today = dayFromNow(0), filled = $derived(fillGoal(open, { number, day, aim }, today));
  onMount(() => { ready = true; });
  const plan = (planTitle: string) => goto('/better-man/plans/new', { state: { planTitle, planFrom: l?.title } }); // kept out of the address
</script>

<svelte:head><title>{l?.title ?? 'A lesson'} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="less" data-screen-code="L2">
  {#if !l}<h1>A lesson</h1><p role="alert">This lesson could not be loaded. Check your signal and open it again.</p>
  {:else}
    <h1>{l.title}</h1>
    <p class="meta">{l.minutes} min. {l.partner ? `From ${l.by}, a community partner. Not a health professional. A professional a person checked has read it.` : `Written by ${l.by}, a professional a person checked. A second professional read it.`} Up since {FMT_DATE_TIME.format(new Date(l.at))}.</p>
    <ReadAloud lines={[l.title, ...l.body]} label="Listen (uses your phone's voice, no data)" />
    <article>{#each l.body as p, i (i)}<p class="body">{p}</p>{/each}</article>
    <section aria-labelledby="put-h"><h2 id="put-h">Put it to work this week?</h2>
      <p class="meta">{l.goals.length ? 'Pick one to start a Plan. You can change the words. It stays on this phone.' : 'Start a Plan in your own words. It stays on this phone.'}</p>
      {#each l.goals as g (g)}<button type="button" class="lk-btn ghost wide" disabled={!ready} aria-expanded={hasBlanks(g) ? open === g : undefined} onclick={() => { if (!hasBlanks(g)) return plan(g); open = open === g ? '' : g; number = day = ''; aim = data.aims.find((a) => a.mine)?.label ?? ''; }}>{g.replace(/\[(number|day|aim)\]/g, '…')}</button>
        {#if open === g}<div class="fill">
          {#if g.includes('[number]')}<label>Your number<input type="number" inputmode="numeric" min="1" max="99" value={number} oninput={(e) => (number = e.currentTarget.value)} /></label>{/if}
          {#if g.includes('[day]')}<label>Your day<input type="date" min={today} bind:value={day} /></label>{/if}
          {#if g.includes('[aim]')}<label>What it is for<select bind:value={aim}><option value="">Pick one</option>{#each data.aims as a (a.label)}<option value={a.label}>{a.label}{a.mine ? ' (you picked this)' : ''}</option>{/each}</select></label>{/if}
          <p aria-live="polite">{filled ?? 'Pick what suits you. Only your phone knows.'}</p>
          <button type="button" class="lk-btn wide" disabled={!filled} onclick={() => plan(filled ?? '')}>Start with this goal</button></div>{/if}{/each}
      <button type="button" class="lk-btn ghost wide" disabled={!ready} onclick={() => plan('')}>Write my own</button></section>
    <section aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ul>{#each l.sources as s, i (i)}<li>{s}</li>{/each}</ul></section>
    <p class="meta">For learning. It is not medical or legal advice, and it is not help in a crisis: use the help button for that.</p>
  {/if}
  <p class="links"><a href="/better-man/lessons">More lessons</a>{#if l?.partner}<a href="/partners">Community partners</a>{/if}<a href="/settings/contact{l?.partner ? `?partner=${encodeURIComponent(l.by)}` : ''}">Something wrong in it? Write to the team</a></p>
</main>
</LookPage>

<style>
  .less, section, article { display: flex; flex-direction: column; gap: var(--rel-md); }
  section { gap: 10px; }
  h1, p { margin: 0; overflow-wrap: anywhere; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .body { font-size: calc(16px * var(--lk-a)); line-height: 1.55; white-space: pre-line; }
  .meta, li { font-size: calc(14px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .fill { display: flex; flex-direction: column; gap: 10px; padding-left: 12px; }
  label { font-weight: 700; display: flex; flex-direction: column; gap: 6px; }
  input, select { min-height: 48px; width: 100%; padding: 0 12px; box-sizing: border-box; font: inherit; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn); }
  ul { margin: 0; padding-left: 20px; } li { overflow-wrap: anywhere; }
  .links { display: flex; flex-wrap: wrap; gap: 0 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
