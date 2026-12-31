<!-- GM-13 Plan a check-in (F153), for a grootman or his man. A time, a yes, and nothing else: no reason, no count of missed ones,
     no guilt. The list calls it "Plan a check-in"; on screen that word means his mood check-in, which a grootman never sees. They talk in their messages; there is no voice call in MCSA. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { tick } from 'svelte';
  import { page } from '$app/state';
  import { enhance } from '$lib/enhance';
  import type { SubmitFunction } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import { noAnswer } from '$lib/jobs';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false), another = $state(false), lost = $state(false), old = $state(false), waiting = $state<Waiting>();
  let head = $state<HTMLElement>();
  const plan = $derived(data.plan), stage = $derived(!data.active ? 'ended' : !plan ? 'none' : plan.past ? 'past' : plan.accepted ? 'agreed' : plan.mine ? 'waiting' : 'asked');
  const when = $derived(plan ? WHEN.format(new Date(plan.at)) : '');
  const picking = $derived(data.open === 'yes' && (stage === 'none' || stage === 'past' || another));
  const job = $derived(`meet:${page.params.id}`);
  const send = (what: string): SubmitFunction => async ({ formData, action }) => {
    busy = true; lost = false; old = true; await waiting?.fresh(job);
    return async ({ result, update }) => {
      // F500: no answer: it waits on his phone. One pair, one time: a later choice takes its place
      if (noAnswer(result) && await waiting?.keep(what, job, action, formData)) another = false;
      else if (result.type === 'error') lost = true; // what he picked stays in the form
      else { old = false; await update({ reset: false }); if (result.type === 'redirect') { another = false; await tick(); head?.focus(); } }
      busy = false;
    };
  };
</script>

<svelte:head><title>Plan a time to talk · Men's Conference SA</title></svelte:head>

{#snippet remind(id: string)}
  <label class="pick" for={id}><input {id} type="checkbox" name="remind" /> <span>Remind me here in the app, about {data.minutes} minutes before</span></label>
{/snippet}
{#snippet off(word: string)}
  <form method="POST" action="?/off" use:enhance={send(`that ${when} is off`)}><input type="hidden" name="plan" value={plan?.id} /><button class="lk-btn wide ghost" disabled={busy}>{word}</button></form>
{/snippet}

<HelpLink />
<LookPage>
<main class="meet" data-screen-code="GM-13" data-stage={stage} data-open={data.open}>
  <h1 tabindex="-1" bind:this={head}>{stage === 'agreed' ? 'You have a time' : 'Plan a time to talk'}</h1>
  <p class="who">With {data.handle}</p>
  {#if lost}<p class="err" role="alert">MCSA didn't answer, so this may not have been saved. When you have signal, try again.</p>
  {:else if form?.message && !old}<p class="err" role="alert">{form.message}</p>{/if}

  <Waiting bind:this={waiting} href={page.url.pathname} />

  {#if stage === 'ended'}<p>You two no longer walk together, so there is nothing to plan.</p>
  {:else}
    {#if stage === 'agreed'}<p class="when">{when}</p><p>You both said yes. You talk in your messages.{plan?.remindMe ? ' We remind you here in the app.' : ''}</p>
    {:else if stage === 'waiting'}<p class="when">{when}</p><p>You suggested this. He can say yes, or pick another time.</p>
    {:else if stage === 'asked'}<p class="when">{when}</p><p>He suggested this time. Say yes, or pick another.</p>
    {:else if stage === 'past'}<p>The time you had, {when}, has come. If it didn't happen, it didn't. Nobody counts it.</p>{/if}

    {#if data.open === 'no_messages'}<p>You talk in your messages, and you two can't message each other here right now. When you can, you can plan a time.</p>
    {:else if data.open === 'break'}<p>{data.iWalk ? "You're on a break. Plan a time when you're back." : "He can't walk with you right now. You can plan a time when he can."}</p>
    {:else if stage === 'asked' && !another}
      <form method="POST" action="?/yes" use:enhance={send(`your yes to ${when}`)}>
        <input type="hidden" name="plan" value={plan?.id} />
        {@render remind('ci-yes')}
        <button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Yes, that works'}</button>
      </form>
    {/if}

    {#if picking}
      <form method="POST" action="?/suggest" use:enhance={(e) => send(`the time you picked, ${e.formData.get('day')} at ${e.formData.get('time')}`)(e)} class="lk-card lk-pad">
        <input type="hidden" name="seen" value={plan?.id ?? ''} />
        <label for="ci-day">Day</label>
        <input id="ci-day" type="date" name="day" min={data.first} max={data.last} required defaultValue={form?.day ?? ''} />
        <label for="ci-time">Time</label>
        <select id="ci-time" name="time" required>
          {#each data.times as t (t)}<option value={t} selected={t === (form?.time || '18:00')}>{t}</option>{/each}
        </select>
        {@render remind('ci-new')}
        <p class="small">You talk in your messages. MCSA has no voice calls yet.</p>
        <button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Send'}</button>
      </form>
    {:else if data.open === 'yes'}<button type="button" class="lk-btn wide ghost" onclick={() => { another = true; }}>Pick another time</button>{/if}

    {#if plan && stage !== 'past'}{@render off(stage === 'asked' ? 'No, not now' : 'Call it off')}<p class="small">No reason needed. He is told it is off, and nothing more.</p>{/if}
  {/if}
  <p>This is not for an emergency. If you or he is not safe, <a href="/help" data-sveltekit-reload>open the help options</a>.</p>
  {#if data.iWalk}<p><a href="/grootman">Your men</a></p>{:else}<p><a href="/?screen=bigbro" data-sveltekit-reload>My grootman</a></p>{/if}
</main>
</LookPage>

<style>
  .meet, form { display: flex; flex-direction: column; gap: 14px; }
  form { margin: 0; }
  p, label { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .when { font-weight: 700; font-size: calc(20px * var(--lk-a)); }
  .small, .who { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .err, label { font-weight: 700; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-weight: 400; }
  .pick input { width: 24px; height: 24px; flex: none; }
  #ci-day, select { width: 100%; box-sizing: border-box; min-height: 48px; padding: 0 12px; border: 1.5px solid var(--t-muted); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font: inherit; }
</style>
