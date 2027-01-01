<!-- F440 (GM-22), the man's side. ⟦COPY-UNREVIEWED⟧ His goals live on this phone, so the days come from here; nothing goes until he presses, and the
     page lists what goes. The words of the "He will see" list are the yes: a change needs a new version in $lib/server/goal-news. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { daysShowedUp, type Goal } from '$lib/goals.js';
  import { loadGoals } from '$lib/goals-store.js';
  import { STANDS, daysWord } from '$lib/goal-news';
  import type { SubmitFunction } from './$types';

  let { data, form } = $props();
  const g = $derived(data.goal);
  let here = $state<'loading' | 'ready' | 'missing' | 'twice' | 'unavailable'>('loading');
  let goal = $state<Goal | null>(null), line = $state(''), busy = $state(false), lost = $state(false);
  const stands = $derived(goal?.reached ? 'reached' : goal?.status === 'paused' ? 'paused' : 'going'), days = $derived(goal ? daysShowedUp([goal]) : 0);

  onMount(async () => {
    if (!g) return;
    try {
      const his = (await loadGoals()).goals.filter((r) => r.goal.title === g.title);
      goal = his.length === 1 ? his[0].goal : null; here = goal ? 'ready' : his.length ? 'twice' : 'missing';
    } catch { here = 'unavailable'; }
  });
  // a send that never arrived keeps his words
  const once: SubmitFunction = ({ action }) => { busy = true; lost = false; return async ({ result, update }) => {
    if (result.type === 'error') lost = true; else { await update({ reset: false }); if (result.type === 'success' && action.search === '?/show') line = ''; }
    busy = false; await tick(); document.getElementById('gn-said')?.focus();
  }; };
</script>

<svelte:head><title>How your goal is going · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="gn" data-screen-code="GM-22">
  <h1>Show how it's going</h1>
  {#if lost}<p id="gn-said" class="said" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that went through. Check your signal, then load this page again.</p>
  {:else if form?.message}<p id="gn-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}
  {#if !g}<p role="alert">This didn't load. Check your signal, then open the page again.</p>
  {:else}
    <h2>{g.title}</h2>
    <section aria-labelledby="gn-now">
      <h3 id="gn-now">What {g.by} sees now</h3>
      {#if g.news}
        <p data-news>{STANDS[g.news.stands].his} {daysWord(g.news.days)}.{#if g.news.line} You wrote: {g.news.line}{/if}</p>
        <form method="POST" action="?/hide" use:enhance={once}><button type="submit" class="lk-btn ghost wide" disabled={busy}>Take this back</button></form>
      {:else}<p data-news>The goal, its step, and the days from when you shared it. Nothing since.</p>{/if}
    </section>
    {#if here === 'loading'}<p role="status" class="lk-wait">Looking for this goal on your phone…</p>
    {:else if here === 'ready' && goal}
      <form method="POST" action="?/show" use:enhance={once} class="send">
        <h3>He will see</h3>
        <ul><li>{STANDS[stands].his}</li><li>{daysWord(days)}.</li><li>Your line, if you write one.</li></ul>
        <p class="meta">Nothing else, and nothing by itself. New days stay on this phone until you press again.</p>
        <input type="hidden" name="days" value={days} /><input type="hidden" name="stands" value={stands} />
        <label for="gn-line">A line about how it's going (you can leave it out)</label>
        <textarea id="gn-line" name="line" rows="3" maxlength="300" bind:value={line}></textarea>
        <HeavyOffer text={line} verb={null} />
        <button type="submit" class="lk-btn wide" disabled={busy}>{busy ? 'Sending…' : `Show ${g.by}`}</button>
      </form>
    {:else if here === 'missing'}<p>This goal isn't on this phone, so there are no newer days to show. If it is on another phone, open this page there.</p>
    {:else if here === 'twice'}<p>Two of your goals have this name, so we can't tell which days to show. Delete the one you don't use, then come back.</p>
    {:else}<p role="alert">This phone could not open your goals, so there is nothing to show. Nothing was sent.</p>{/if}
  {/if}
  <p><a href="/cosign">Copies other men have</a></p>
</main>
</LookPage>

<style>
  .gn, .send, section { display: flex; flex-direction: column; gap: 14px; }
  section { margin: 0; gap: 10px; }
  h2, h3 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); overflow-wrap: anywhere; }
  h3 { font-size: calc(20px * var(--lk-a)); }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .said { font-weight: 700; }
  label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  textarea { padding: 12px; font: inherit; font-size: calc(16px * var(--lk-a)); color: var(--t-ink); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-card); width: 100%; box-sizing: border-box; }
</style>
