<!-- F12 · N117 Co-sign request, a brother's view: the Plan's name, its next step and the days, and nothing else of his. Forms post
     to the server, so they work with JavaScript off. A grootman's own view stays at /grootman/[id]/cosign (§12.6). -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { PLANS_COPY } from '$lib/plans.js';
  import type { SubmitFunction } from './$types';

  let { data, form } = $props();
  const a = $derived(data.ask);
  $effect.pre(() => { if (form?.line) line = form.line; });
  let busy = $state(false), line = $state(untrack(() => form?.line ?? '')), lost = $state(false), report = $state(false);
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
  <h1>{a.handle} asked you to back a Plan</h1>
  <section class="lk-card lk-pad" aria-labelledby="n117-plan">
    <h2 id="n117-plan">{a.title}</h2>
    <p>{a.step}</p>
    <p class="meta">Days he showed up when he asked: {a.days}</p>
  </section>
  <p class="meta">{PLANS_COPY.cosign.brother.allYouSee}</p>
  {#if lost}<p id="n117-said" class="said" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that went through. Check your signal, then load this page again.</p>
  {:else if form?.message}<p id="n117-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}

  {#if a.answer === 'cosigned'}<p class="said">You co-signed this Plan. Respect.</p>
  {:else if a.answer === 'declined'}<p class="said">You passed on this one. His Plan carries on.</p>
  {:else}
    {#if a.lost}<p class="said">These words could not be opened, so you can't {a.answer === null ? 'co-sign or suggest anything now. The fault is on our side. You can still pass.' : 'answer them now. The fault is on our side.'} If this stays, ask him to cancel this request and ask again.</p>{#if form?.bad && form.line}<p>Not sent. Your line was: {form.line}</p>{/if}<!-- ⟦COPY-UNREVIEWED⟧ -->
    {:else}<form method="POST" action="?/cosign" use:enhance={once}><button type="submit" class="lk-btn wide" disabled={busy}>Co-sign</button></form>{/if}
    {#if a.answer === null}
      {#if !a.lost}<form method="POST" action="?/tweak" use:enhance={once} class="tweak">
        <label for="n117-line">Suggest a tweak (one line)</label>
        <input id="n117-line" name="line" maxlength="300" required autocomplete="off" bind:value={line} />
        <button type="submit" class="lk-btn ghost wide" disabled={busy}>Send the suggestion</button>
      </form>{/if}
      <form method="POST" action="?/pass" use:enhance={once}><button type="submit" class="lk-btn ghost wide" disabled={busy}>Not me this time</button></form>
    {:else}<p class="meta">{a.tweakLost ? 'What you suggested could not be opened. The fault is on our side.' : `You suggested: ${a.tweak}`}</p>{/if}
  {/if}
  <button type="button" class="lk-btn ghost sm" onclick={() => (report = true)}>Report {a.handle}</button>
  <p class="links"><a href="/help" data-sveltekit-reload>Worried about him? Open the help numbers</a> <a href="/cosign">All requests</a></p>
</main>
</LookPage>
<ReportSheet bind:open={report} kind="member" ref={a.handle} targetHandle={a.handle} />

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
