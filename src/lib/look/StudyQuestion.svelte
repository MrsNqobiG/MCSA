<!-- ST-26 (F395): one short question from a study he joined. A part of Home, not a sheet over it: help is never covered. Fixed answers, one tap to skip.
     With no signal his answer waits on this screen only, and says so; nothing is kept on the phone. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { send } from '$lib/recovered-client';
  type Ask = { study: string; title: string; by: string; q: number; day: string; ask: string; choices: string[] };
  let { ask }: { ask: Ask } = $props();
  let pick = $state<number | null>(null), view = $state<'shut' | 'open' | 'sending' | 'waiting' | 'sent' | 'skipped' | 'over'>('shut'), wrong = $state(''), done = $state<HTMLElement>(), box = $state<HTMLElement>(), wants: number | null | undefined;
  async function go(choice: number | null) {
    if (view === 'sending') return;
    const shut = view === 'shut'; wants = choice; wrong = ''; view = 'sending';
    const r = await send(fetch, 'POST', '/api/study-question', { study: ask.study, q: ask.q, day: ask.day, choice });
    if (r.ok) { wants = undefined; view = choice === null ? 'skipped' : 'sent'; setTimeout(() => done?.focus(), 0); }
    else if (r.reason === 'over') { wants = undefined; view = 'over'; setTimeout(() => done?.focus(), 0); }
    else if (r.reason === 'offline') view = 'waiting';
    else { view = shut ? 'shut' : 'open'; wrong = r.reason === 'signed_out' ? 'You are signed out, so nothing was sent.' : "That didn't go. Try again in a minute."; }
  }
  const see = () => { view = 'open'; setTimeout(() => box?.focus(), 0); };
  const press = () => { if (pick === null) wrong = 'Pick an answer first, or skip.'; else void go(pick); };
  onMount(() => { const back = () => { if (view === 'waiting' && wants !== undefined) void go(wants); }; addEventListener('online', back); return () => removeEventListener('online', back); });
</script>

<section class="lk-card ask" aria-labelledby="sq-h" data-screen-code="ST-26" data-ask={view}>
  {#if view === 'sent' || view === 'skipped' || view === 'over'}
    <p tabindex="-1" bind:this={done} role="status">{view === 'sent' ? 'Sent. Thank you.' : view === 'skipped' ? 'Skipped. That changes nothing.' : 'This question is closed now. Nothing was sent.'}</p>
  {:else if view === 'shut'}<!-- Home is what the man next to him sees: the study's name and the question open on his tap -->
    <h2 id="sq-h">A study you joined has one short question</h2>
    <div class="two"><button type="button" class="lk-btn" onclick={see}>See it</button><button type="button" class="lk-btn ghost" onclick={() => void go(null)}>Skip</button></div>
    {#if wrong}<p role="alert">{wrong}</p>{/if}
  {:else}
    <h2 id="sq-h" tabindex="-1" bind:this={box}>A question from a study you joined</h2>
    <p class="who">{ask.title}. Approved by {ask.by}.</p>
    <fieldset disabled={view !== 'open'}><legend>{ask.ask}</legend>
      {#each ask.choices as c, i (c)}<label><input type="radio" name="sq" value={i} bind:group={pick} /> <span>{c}</span></label>{/each}
    </fieldset>
    <div class="two"><button type="button" class="lk-btn" aria-disabled={view === 'sending'} onclick={press}>{view === 'waiting' ? 'Try again' : 'Send'}</button><button type="button" class="lk-btn ghost" aria-disabled={view === 'sending'} onclick={() => void go(null)}>Skip</button></div>
    <p role="status">{view === 'sending' ? 'Sending…' : view === 'waiting' ? 'Not sent yet. No signal. It goes by itself if signal comes back while this page is open.' : ''}</p>
    {#if wrong}<p role="alert">{wrong}</p>{/if}
    <p class="who">Skipping changes nothing. Nobody reads your answer as it comes in. If things are heavy, use the help button.</p>
    <a href="/privacy/research/{ask.study}">Leave this study</a>
  {/if}
</section>

<style>
  .ask { display: flex; flex-direction: column; gap: 10px; width: calc(100% - 32px); padding: 14px 18px; }
  h2, p { margin: 0; overflow-wrap: anywhere; } h2 { font: 500 calc(21px * var(--lk-a)) / 1.1 var(--lk-display); color: var(--t-text); }
  p:empty { display: none; } .who { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; } legend { padding: 0 0 6px; font-weight: 700; overflow-wrap: anywhere; }
  label { display: flex; align-items: center; gap: 12px; min-height: 48px; overflow-wrap: anywhere; } label span { min-width: 0; } input { width: 22px; height: 22px; flex: none; accent-color: var(--t-accent); }
  .two { display: flex; flex-wrap: wrap; gap: 10px; } .two .lk-btn { flex: 1 1 110px; }
  a { display: flex; align-items: center; min-height: 48px; color: var(--t-text); align-self: flex-start; }
</style>
