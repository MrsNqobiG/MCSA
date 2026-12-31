<!-- BM-45 · Ask the brother's fund (private), and BM-46 · Nominate a brother (private) [D] (Screens List §3; Δ044, Δ049, Δ186).
     F15: a real request, read and decided by an admin (AD-17, /admin/fund). Closed, and it says so, while the fund is empty.
     A brother who was named is told only of a yes, and never that he was named. Works without JavaScript. -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer, { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import { BETTER_MAN_MORE } from '$lib/better-man-more.js';
  import type { SubmitFunction } from './$types';

  const copy = BETTER_MAN_MORE.brothersFund;
  const WHAT = { ticket: 'A ticket', course: 'A course' };
  let { data, form } = $props();
  let busy = $state(false), lost = $state(false);
  // his words, each form its own: kept through every answer but a yes to that form
  const back = (b: boolean) => untrack(() => (form && 'note' in form && form.forBrother === b ? String(form.note) : ''));
  /** F72: what he picked or typed before this code arrived stays (Safari on CI: the list went back to "Pick a brother", and the form then refused to send without a word) */
  const early = (id: string, was: string) => (typeof document === 'undefined' ? was : (document.getElementById(id) as HTMLSelectElement | HTMLTextAreaElement | null)?.value || was);
  let mine = $state(early('fund-note', back(false))), his = $state(early('fund-why', back(true))), brother = $state(early('fund-who', ''));
  // L942 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ ⟦LAWYER⟧: he is told to ask again only where he can (for a brother: while he may still name him); what he takes back is deleted, and "may open again" is said only while it may
  const whyLost = (a: { forGood: boolean; brother?: string }) => {
    const again = data.hasMoney && data.canWrite && (a.brother === undefined || data.brothers.includes(a.brother));
    if (a.forGood) return 'We lost what you wrote for good, so nobody can answer it. The fault is ours. ' + (again ? 'You can take it back and ask again.' : "You can take it back, but you can't send a new one now.");
    return "We can't open what you wrote, so nobody can answer it now. The fault is ours. " + (again ? "The words may open again. If you don't want to wait, you can take it back and ask again." : "The words may open again, so leave it here if you can. If you take it back, you can't send a new one now.");
  };
  const waiting = $derived(data.asks.some((a) => a.open)), stuck = $derived(data.asks.some((a) => a.open && a.lost)); // stuck: the line beside that request says what he can do, and nothing here may say otherwise
  const canAsk = $derived(data.hasMoney && data.canWrite && !waiting), canName = $derived(data.hasMoney && data.canWrite && data.brothers.length > 0);
  /** L942: words of his that no form on this page holds any more, after "Not sent": shown to him, never dropped */
  const kept = $derived([canAsk ? '' : mine, canName ? '' : his].filter((w) => w.trim()).join('\n\n'));
  const send: SubmitFunction = ({ cancel, action, formData }) => {
    if (busy) { cancel(); return; }
    busy = true; lost = false;
    return async ({ result, update }) => {
      if (result.type === 'success' && action.search === '?/ask' && !formData.has('brother')) carryHelp(String(formData.get('note') ?? '')); // F237: his form goes; the offer stays
      if (result.type === 'error') lost = true;
      // a refusal means this page may be out of date; after "no answer" it stays, so the same try again counts once
      else {
        if (result.type === 'success' && action.search === '?/ask') { if (formData.has('brother')) { his = ''; brother = ''; } else mine = ''; } // first: they went, so they are not "kept"
        await update({ reset: result.type === 'success', refreshAll: result.type !== 'failure' || result.status !== 503 });
      }
      busy = false; await tick(); document.getElementById('fund-said')?.focus();
    };
  };
</script>

<svelte:head><title>The brother's fund · Men's Conference SA</title></svelte:head>

{#snippet what(question: string)}
  <fieldset><legend>{question}</legend>
    {#each copy.items as item (item.id)}<label class="pick"><input type="radio" name="what" value={item.what} required /> <span>{item.label}</span></label>{/each}
  </fieldset>
{/snippet}

<HelpLink />
<LookPage>
<main class="fund" data-screen-code="BM-45" data-state={data.state}>
  <h1>{copy.title}</h1>
  <p class="lede">{copy.lead}</p>
  {#if lost}<p id="fund-said" class="said" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that was sent. Check your signal, then load this page again.</p>
  {:else if form?.message}<p id="fund-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}

  {#if data.state === 'signed_out'}
    <p>Sign in to ask. <a href="/signin?next=%2Fbetter-man%2Fbrothers-fund">Sign in</a></p>
  {:else if data.state === 'staff'}
    <p>The fund is for members. Admins answer requests on the <a href="/admin/fund">fund desk</a>.</p>
  {:else if data.state === 'failed'}
    <p role="alert">MCSA could not load the fund. Nothing is lost. <a href="/better-man/brothers-fund">Try again</a></p>
  {:else}
    {#if data.asks.length}
      <section aria-labelledby="mine-h">
        <h2 id="mine-h">For you</h2>
        <ul>
          {#each data.asks as a, i (a.id ?? i)}
            <li><p><b>{WHAT[a.what]}</b><span>{a.outcome === 'funded' ? 'Yes from the fund' : a.outcome === 'declined' ? 'Not this time' : 'With staff'}</span></p>
              {#if a.answer}<p class="answer">{a.answer}</p>{/if}
              {#if a.lost}<p class="answer">{whyLost(a)}</p>{/if}
              {#if a.open && a.id}<form method="POST" action="?/takeBack" use:enhance={send}><input type="hidden" name="id" value={a.id} /><button type="submit" class="lk-btn ghost sm" disabled={busy}>Take it back</button></form>{/if}</li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if data.named.length}
      <section aria-labelledby="named-h">
        <h2 id="named-h">Brothers you named</h2>
        <ul>
          {#each data.named as a (a.id)}
            <li><p><b>{a.brother}</b><span>{WHAT[a.what]}{' · '}{a.open ? 'With staff' : 'Staff have looked at it'}</span></p>
              {#if a.lost}<p class="answer">{whyLost(a)}</p>{/if}
              {#if a.open}<form method="POST" action="?/takeBack" use:enhance={send}><input type="hidden" name="id" value={a.id} /><button type="submit" class="lk-btn ghost sm" aria-label="Take it back: your request for {a.brother}" disabled={busy}>Take it back</button></form>{/if}</li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if !data.hasMoney}
      <p class="notice" role="note">{copy.empty}</p>
    {:else if !data.canWrite}
      <!-- L942: no key on this server. Neither his words nor a yes could be stored, so nothing here invites him to try. ⟦COPY-UNREVIEWED⟧ -->
      <p class="notice" role="note">Nobody can ask the fund now. The fault is on our side.</p>
    {/if}
    {#if kept}<p>What you wrote:</p><p class="wrote">{kept}</p>{/if}
    {#if kept || !canAsk}<HeavyOffer text={kept} verb={null}/>{/if}
    {#if data.hasMoney}
      {#if waiting && !stuck && !data.canWrite}<p>Your request is with staff.</p>
      {:else if canAsk || (waiting && !stuck)}<section aria-labelledby="ask-h">
        <h2 id="ask-h">Ask for yourself</h2>
        {#if waiting}<p>Your request is with staff. You can ask again after they answer.</p>
        {:else}
          <form method="POST" action="?/ask" class="ask" use:enhance={send}>
            {@render what('What do you need?')}
            <label for="fund-note">{copy.askNote}</label>
            <textarea id="fund-note" name="note" rows="3" maxlength="300" bind:value={mine}></textarea>
            <HeavyOffer text={mine} verb="send"/>
            <p class="meta">{copy.privacyNote} A person decides, never a computer.</p>
            <button type="submit" class="lk-btn wide" aria-disabled={busy}>{busy ? 'Sending…' : 'Ask privately'}</button>
          </form>
        {/if}
      </section>{/if}
      {#if canName}
        <section aria-labelledby="name-h">
          <h2 id="name-h">Name a brother</h2>
          <form method="POST" action="?/ask" class="ask" use:enhance={send}>
            <label for="fund-who">Which brother?</label>
            <select id="fund-who" name="brother" required bind:value={brother}><option value="">Pick a brother</option>{#each data.brothers as b (b)}<option value={b}>{b}</option>{/each}</select>
            {@render what('What does he need?')}
            <label for="fund-why">{copy.askNote}</label>
            <textarea id="fund-why" name="note" rows="3" maxlength="300" bind:value={his}></textarea>
            <HeavyOffer text={his} verb="send"/>
            <p class="meta">{copy.named} A person decides, never a computer.</p>
            <button type="submit" class="lk-btn wide" aria-disabled={busy}>{busy ? 'Sending…' : 'Nominate privately'}</button>
          </form>
        </section>
      {/if}
    {/if}
  {/if}
  <p class="links"><a href="/better-man/courses">Free courses</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .said { font-weight: 700; }
  section, .ask { display: flex; flex-direction: column; gap: 12px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  li { padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  li p { margin: 0; overflow-wrap: anywhere; }
  li p:first-child { display: flex; flex-direction: column; gap: 4px; }
  li span, .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .answer, .wrote { white-space: pre-wrap; }
  .notice { margin: 0; padding: 14px 16px; border-radius: var(--lk-radius-card); background: var(--t-wash); }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  legend { padding: 0; margin-bottom: 8px; font-weight: 700; }
  .ask > label { font-weight: 700; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 14px; border-radius: var(--lk-radius-btn); background: var(--t-surface); }
  .pick input { width: 24px; height: 24px; flex: none; accent-color: var(--t-accent); }
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
