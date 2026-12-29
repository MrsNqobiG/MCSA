<!-- N117 Co-sign request, a grootman's view (GM-20 one line, GM-21 "Not me this time", GM-22 the goal he co-signed). The goal's
     name, its next step and the days, and nothing else of his. "Worried about him?" opens the help numbers: a grootman never
     handles a crisis alone (NODE A14). Forms post to the server, so they work with JavaScript off. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { STANDS, daysWord } from '$lib/goal-news';
  import { FMT_DAY } from '$lib/sa-time';
  import type { SubmitFunction } from './$types';

  let { data, form } = $props();
  const a = $derived(data.share), him = $derived(data.handle ?? '');
  $effect.pre(() => { if (form?.line) line = form.line; });
  let busy = $state(false), line = $state(''), lost = $state(false), report = $state(false);
  // an answer that never arrived keeps the page, and his words, as they are
  const once: SubmitFunction = () => { busy = true; lost = false; return async ({ result, update }) => {
    if (result.type === 'error') lost = true; else await update({ reset: false });
    busy = false; await tick(); document.getElementById('n117-said')?.focus();
  }; };
</script>

<svelte:head><title>Co-sign request · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="ask" data-screen-code="N117" data-answer={a.answer ?? 'none'}>
  <h1>{a.answer === 'cosigned' ? `${him}'s goal` : `${him} asked you to co-sign a goal`}</h1>
  <section class="lk-card lk-pad" aria-labelledby="n117-plan">
    <h2 id="n117-plan">{a.title}</h2>
    <p>{a.step}</p>
    <p class="meta">Days he showed up when he shared it: {a.days}</p>
  </section>
  <p class="meta">This is all he chose to share. You can't change or stop his goal.</p>
  {#if lost}<p id="n117-said" class="said" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that went through. Check your signal, then load this page again.</p>
  {:else if form?.message}<p id="n117-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}

  {#if a.answer === 'cosigned'}{#if lost || !form?.message}<p class="said">You co-signed this goal. Respect.</p>{/if}
    {#if a.news}<section data-screen-code="GM-22" aria-labelledby="gm22-news"><h2 id="gm22-news">How it's going</h2><p>{STANDS[a.news.stands].him} {daysWord(a.news.days)}.</p>{#if a.news.line}<p>He wrote: {a.news.line}</p>{/if}<p class="meta">He showed you this on {FMT_DAY.format(new Date(a.news.at))}. It changes only when he shows you more.</p></section>
    {:else}<p class="meta">The days don't move here by themselves. He shows you more when he wants to.</p>{/if}
    {#if data.canWrite}<a class="lk-btn wide" href="/messages/ask?handle={encodeURIComponent(him)}" data-sveltekit-reload>Send a word of respect</a>{/if}{#if a.tweak}<p class="meta">You suggested: {a.tweak}</p>{/if}
  {:else if a.answer === 'declined'}{#if lost || !form?.message}<p class="said">You passed on this one. His goal carries on.</p>{/if}
  {:else}
    <form method="POST" action="?/cosign" use:enhance={once}><button type="submit" class="lk-btn wide" disabled={busy}>Co-sign</button></form>
    {#if a.answer === null}
      <form method="POST" action="?/tweak" use:enhance={once} class="tweak">
        <label for="n117-line">Suggest a tweak (one line)</label>
        <input id="n117-line" name="line" maxlength="300" required autocomplete="off" bind:value={line} />
        <button type="submit" class="lk-btn ghost wide" disabled={busy}>Send the suggestion</button>
      </form>
      <form method="POST" action="?/pass" use:enhance={once}><button type="submit" class="lk-btn ghost wide" disabled={busy}>Not me this time</button></form>
    {:else}<p class="meta">You suggested: {a.tweak}</p>{/if}
  {/if}
  <button type="button" class="lk-btn ghost sm" onclick={() => (report = true)}>Report {him}</button>
  <p class="links"><a href="/help" data-sveltekit-reload>Worried about him? Open the help numbers</a> <a href="/grootman/requests">All requests</a></p>
</main>
</LookPage>
<ReportSheet bind:open={report} kind="member" ref={him} targetHandle={him} />

<style>
  .ask { display: flex; flex-direction: column; gap: 14px; }
  h1 { overflow-wrap: anywhere; }
  section { margin: 0; display: flex; flex-direction: column; gap: 6px; }
  h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); overflow-wrap: anywhere; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .said { font-weight: 700; }
  .tweak { display: flex; flex-direction: column; gap: 8px; }
  label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  input { min-height: 48px; padding: 0 12px; font: inherit; font-size: calc(16px * var(--lk-a)); color: var(--t-ink); background: var(--t-surface); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-card); width: 100%; box-sizing: border-box; }
  .links { display: flex; flex-wrap: wrap; gap: 4px 18px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
