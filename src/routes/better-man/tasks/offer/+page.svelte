<!-- BM-31 Task offer (accept or decline) [D]; F157 made it real. Who set it → the task (a fixed type + a short line) → Accept · Not
     for me (same weight). Accept makes it an active Plan on this phone too (goals-store.js); "Not for me" costs nothing and no
     reason is asked. That it is done reaches his grootman only if he ticks that. Never expires (Δ014). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { enhance } from '$lib/enhance';
  import type { SubmitFunction } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import { noAnswer } from '$lib/jobs';
  import ReportSheet from '$lib/components/ReportSheet.svelte';
  import { addGoal } from '$lib/goals-store.js';
  import { dayOf } from '$lib/sa-time';
  import { planFromOffer } from '$lib/plans.js';
  import T from '../../../../../config/task-offer.v0.json';

  let { data, form } = $props();
  const offer = T.demo;
  let mounted = $state(false), busy = $state(false), lost = $state(false), said = $state(''), old = $state(false), waiting = $state<Waiting>(), error = $state('');
  let answer = $state<'open' | 'declined'>('open');
  let report = $state(false), about = $state('');
  let head = $state<HTMLElement>();
  onMount(() => { mounted = true; });
  type Task = (typeof data.tasks)[number];

  async function accept() {
    if (busy) return;
    busy = true; error = '';
    try { const id = await addGoal(planFromOffer(offer)); await goto(`/better-man/plans/${id}?started=1`); }
    catch { error = "This phone's private storage didn't save it. Try again."; }
    finally { busy = false; }
  }
  /** `plan`: his yes also makes it one of his Plans, which live on this phone only */
  const planned = (t: Task) => addGoal(planFromOffer({ type: t.kind, line: t.line, theme: t.theme, when: t.day ? `it is ${dayOf(t.day)}, or before` : 'I have the time' })).then(() => true, () => false);
  const send = (words: string, plan?: Task): SubmitFunction => async ({ formData, action }) => {
    busy = true; lost = false; said = ''; old = true; await waiting?.fresh(`offer:${formData.get('task')}`);
    return async ({ result, update }) => {
      const t = data.tasks.find((x) => x.id === formData.get('task'));
      // F500: his answer to his grootman waits on his phone. One to a professional never does: nothing from care is kept there
      if (noAnswer(result) && t && t.from !== 'pro' && await waiting?.keep(`your answer to a task from ${t.by}`, `offer:${t.id}`, action, formData)) { if (plan && (await planned(plan))) said = "It's in My plans on this phone now."; }
      else if (result.type === 'error') lost = true;
      else { old = false;
        if (result.type === 'success' && plan) {
          words = (await planned(plan)) ? "It's yours now, and it's in My plans on this phone." : "It's yours now. This phone's private storage didn't keep it in My plans, so find it here.";
        }
        await update({ reset: false });
        if (result.type === 'success') { said = words; await tick(); head?.focus(); }
      }
      busy = false;
    };
  };
</script>

<svelte:head><title>Task offer · Men's Conference SA</title></svelte:head>

{#snippet press(action: string, id: string, word: string, line: string, words: string, look = 'ghost', plan: Task | undefined = undefined)}
  <form method="POST" action="?/{action}" use:enhance={send(words, plan)}><input type="hidden" name="task" value={id} /><button class="lk-btn wide {look}" disabled={busy} aria-label="{word}: {line}">{word}</button></form>
{/snippet}

<HelpLink />
<LookPage>
<main class="to lk-open" data-screen-code="BM-31">
  <h1 tabindex="-1" bind:this={head}>Tasks offered to you</h1>
  {#if lost}<p class="said" role="alert">MCSA didn't answer, so this may not have been saved. When you have signal, open this page again to see.</p>
  {:else if form && 'message' in form && !old}<p class="said" role="alert">{form.message}</p>
  {:else if said}<p class="said" role="status">{said}</p>{/if}

  {#if data.signedIn}
    <Waiting bind:this={waiting} href="/better-man/tasks/offer" />
    {#if data.failed}<p role="status">Your tasks can't load right now. Try again in a moment.</p>
    {:else if !data.tasks.length}<p>{T.emptyLine}</p>
    {:else}
      <p class="meta">You decide, and you can drop one any time. No reason needed. {T.manPowerLine}</p>
      <ul>
        {#each data.tasks as t (t.id)}
          <li class="lk-card lk-pad" data-task={t.stage}>
            <p class="lk-label">From {t.by || 'somebody who has left'}{t.from === 'pro' ? ', a professional' : ', your grootman'}</p>
            <h2>{t.kind}</h2>
            <p>{t.line}</p>
            {#if t.day}<p class="meta">By {dayOf(t.day)}, if it suits you.</p>{/if}
            {#if t.stage === 'offered'}
              <div class="row">{@render press('accept', t.id, 'Accept', t.line, '', '', t)}{@render press('decline', t.id, 'Not for me', t.line, 'Passed. Nothing lost.', '')}</div>
            {:else if t.stage === 'yes'}
              <form method="POST" action="?/done" use:enhance={send('Good. Marked as done.')} class="done">
                <input type="hidden" name="task" value={t.id} />
                <label class="pick"><input type="checkbox" name="tell" /> <span>Let him know I did it</span></label>
                <button class="lk-btn wide" disabled={busy} aria-label="I did it: {t.line}">I did it</button>
              </form>
              {@render press('drop', t.id, 'Drop it', t.line, 'Dropped. Nobody is told.')}
            {:else if t.stage === 'done'}
              <p class="said">You did it. He doesn't know: that's up to you.</p>
              {@render press('tell', t.id, 'Let him know', t.line, 'He knows now.')}
              {@render press('drop', t.id, 'Take it off my list', t.line, 'Off your list. Nobody is told.')}
            {:else}
              <p class="said">{t.stage === 'told' ? 'You did it, and he knows.' : 'You did it, and he confirmed it.'}</p>
              {#if t.stage === 'confirmed'}<p class="meta"><a class="mp" href="/profile/man-power">My Man Power</a></p>{/if}
              {@render press('drop', t.id, 'Take it off my list', t.line, 'Off your list. Nobody is told.')}
            {/if}
            {#if t.by}<button type="button" class="lk-btn wide ghost" disabled={!mounted} aria-label="Report {t.by}" onclick={() => { about = t.by; report = true; }}>Report {t.by}</button>{/if}
          </li>
        {/each}
      </ul>
    {/if}
  {:else if !data.demo}
    <p>When your grootman or a professional sets you a task, it shows here once you're signed in.</p>
    <a class="lk-btn wide" href="/signin?next=/better-man/tasks/offer" data-sveltekit-reload>Sign in</a>
  {:else}
    <p class="demo" role="note">Demo data: a synthetic offer, so you can see how it works.</p>
    {#if answer === 'declined'}
      <p class="said" role="status">Declined. Nothing lost.</p>
    {:else}
      <section class="lk-card lk-pad" aria-labelledby="to-task">
        <p class="lk-label">From your {offer.from}, @{offer.fromHandle}</p>
        <h2 id="to-task">{offer.type}</h2>
        <p>{offer.line}</p>
        <p class="meta">{T.manPowerLine}</p>
      </section>
      {#if error}<p class="said" role="alert">{error}</p>{/if}
      <div class="row">
        <button type="button" class="lk-btn" disabled={!mounted || busy} onclick={accept}>Accept</button>
        <button type="button" class="lk-btn" disabled={!mounted || busy} onclick={() => (answer = 'declined')}>Not for me</button>
      </div>
      <p class="meta">If you accept, it becomes one of your Plans on this phone. You can drop it any time.</p>
    {/if}
  {/if}
  <p><a class="back" href="/better-man/plans">Back to My plans</a></p>
</main>
</LookPage>
{#if about}<ReportSheet bind:open={report} kind="member" ref={about} targetHandle={about} />{/if}

<style>
  .to { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px 16px 32px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h2 { font: 500 calc(30px * var(--lk-a)) / 1.12 var(--lk-display); margin: 4px 0 8px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .demo { margin: 0; padding: 10px 12px; border: 1.5px dashed var(--t-line); border-radius: var(--lk-radius-btn); font-weight: 700; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .said { margin: 0; font-weight: 700; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row > * { flex: 1 1 120px; }
  .open-row { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
  .to > :not(.lk-card) { margin-left: 16px; margin-right: 16px; }
  ul { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 14px; }
  .to > .lk-btn { width: calc(100% - 32px); box-sizing: border-box; }
  li p, li h2 { margin: 0; overflow-wrap: anywhere; }
  .done { display: flex; flex-direction: column; gap: 10px; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: calc(16px * var(--lk-a)); }
  .pick input { width: 24px; height: 24px; flex: none; }
  .mp { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
