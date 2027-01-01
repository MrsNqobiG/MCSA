<!-- AD-17 · Brother's fund requests [D] (Screens List §15; Δ044, Δ049, Δ186). The balance staff entered → each request →
     Fund it / Not this time, with words for the man. Which requests to favour is an open operator decision, so none is shown. -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import type { SubmitFunction } from './$types';

  let { data, form } = $props();
  let busy = $state(false), lost = $state(false);
  // the words typed for each request stay until that request is answered
  const words = $state<Record<string, string>>(untrack(() => (form && 'id' in form && form.id ? { [form.id]: form.answer } : {})));
  /** L942: an answer that was typed and has no box any more (no key here, or his words stopped opening): shown, never dropped */
  const unboxed = $derived(Object.entries(words).filter(([id, w]) => w?.trim() && !data.requests.some((r) => r.id === id && data.canAnswer && !(r.lost && r.named))).map(([, w]) => w));
  const send: SubmitFunction = ({ cancel, formData }) => {
    const id = String(formData.get('id') ?? '');
    if (busy) { cancel(); return; }
    busy = true; lost = false;
    return async ({ result, update }) => {
      if (result.type === 'success' && id) delete words[id]; // saved: it needs no showing
      if (result.type === 'error') lost = true;
      // a refusal means this page may be out of date; after "no answer" it stays, so the same try again counts once
      else await update({ reset: result.type === 'success', refreshAll: result.type !== 'failure' || result.status !== 503 });
      busy = false; await tick(); document.getElementById('desk-said')?.focus();
    };
  };
</script>

<svelte:head><title>Brother's fund requests · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="AD-17">
  <h1>Brother's fund requests</h1>
  <p class="lede">Only admins see who asked, who was named, and by whom.</p>
  {#if lost}<p id="desk-said" class="said" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that was saved. Your words are still here. Load this page again and check before you try again.</p>
  {:else if form?.message}<p id="desk-said" class="said" role={form.bad ? 'alert' : 'status'} tabindex="-1">{form.message}</p>{/if}

  {#each unboxed as w, i (i)}<p>What you wrote:</p><p class="note">{w}</p>{/each}<!-- L942 ⟦COPY-UNREVIEWED⟧ -->

  <section aria-labelledby="money-h">
    <h2 id="money-h">Balance</h2>
    <p class="sum">R{data.balance}</p>
    <form method="POST" action="?/money" use:enhance={send}>
      <input type="hidden" name="ref" value={data.ref} />
      <label for="rand">Add money a sponsor has paid, in whole rands</label>
      <input id="rand" name="rand" inputmode="text" autocomplete="off" required />
      <p class="meta">No money moves here. Type a minus to correct a mistake. Every entry is logged with your name.</p>
      <button type="submit" class="lk-btn ghost" disabled={busy}>Save</button>
    </form>
    {#if data.entries.length}
      <h3 id="entries-h">Last entries</h3>
      <ol class="entries" aria-labelledby="entries-h">{#each data.entries as e, i (i)}<li><b>{e.rand < 0 ? '−' : '+'}R{Math.abs(e.rand)}</b> <time datetime={e.at}>{e.at.slice(0, 10)}</time></li>{/each}</ol>
    {/if}
  </section>

  <h2 id="asks-h">Waiting for an answer</h2>
  {#if data.requests.length === 0}<p>Nobody is waiting.</p>
  {:else}
    {#if !data.canAnswer}<p class="notice" role="note">This server has no field key, so no answer with words can be saved now. The only answer it can save is a no to a request that names a man and has no note. The key has to be put back first: ask whoever runs the server.</p>{/if}<!-- L942 ⟦COPY-UNREVIEWED⟧ -->
    <ul aria-labelledby="asks-h">
      {#each data.requests as r (r.id)}
        <li>
          <h3>{r.named ? `${r.from} named ${r.named}` : `${r.from} asked for himself`}</h3>
          <p class="meta">{r.what === 'ticket' ? 'A ticket' : 'A course'}{' · '}<time datetime={r.at}>{r.at.slice(0, 10)}</time></p>
          {#if r.note}<p class="note">{r.note}</p>{/if}
          {#if r.lost}<p><b>You can't fund this one now: nobody can read what he wrote.</b> The key may only be missing, so ask whoever runs the server first. {r.named ? "If the words are gone for good, only the man who asked can take this back, and he can ask again only while there is money in the fund. His own page tells him so. A no from here would reach nobody." : !data.canAnswer ? '' : `If the words are gone for good, tell him so with "Not this time", say the fault is ours, and ${data.balance > 0 ? 'ask him to ask again' : 'say that he can ask again once there is money in the fund'}.`}</p>{/if}<!-- ⟦COPY-UNREVIEWED⟧ -->
          {#if !(r.lost && r.named) && (data.canAnswer || r.named)}
          <form method="POST" action="?/decide" use:enhance={send}>
            <input type="hidden" name="id" value={r.id} />
            {#if data.canAnswer}<label for="a-{r.id}">What {r.named ?? r.from} should know</label>
            <textarea id="a-{r.id}" name="answer" rows="2" maxlength="300" bind:value={words[r.id]}></textarea>
            <p class="meta">{r.named ? `Needed for a yes only. A no reaches nobody. Don't write that somebody named him.` : 'He sees these words with your answer, not your name.'}</p>{:else}<p class="meta">A no reaches nobody, so it needs no words.</p>{/if}
            {#if !r.lost && data.canAnswer}<label for="r-{r.id}">Cost in whole rands, for a yes</label>
            <input id="r-{r.id}" name="rand" inputmode="numeric" autocomplete="off" />{/if}
            <div class="row">
              {#if !r.lost && data.canAnswer}<button type="submit" name="outcome" value="funded" class="lk-btn" disabled={busy}>Fund it</button>{/if}
              <button type="submit" name="outcome" value="declined" class="lk-btn ghost" disabled={busy}>Not this time</button>
            </div>
          </form>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  .said, label { font-weight: 700; }
  .sum { margin: 0; font: 500 calc(34px * var(--lk-a)) / 1 var(--lk-display); }
  section, form { display: flex; flex-direction: column; gap: 10px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
  .entries { list-style: none; margin: 0; padding: 0; }
  .entries li { padding: 4px 0; display: block; background: none; }
  li { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  h3 { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.15 var(--lk-display); overflow-wrap: anywhere; }
  li p { margin: 0; overflow-wrap: anywhere; }
  .note { white-space: pre-wrap; }
  .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row .lk-btn { width: auto; flex: 1 1 130px; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
