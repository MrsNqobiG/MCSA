<!-- GM-47 Set a task (F157): a type from a fixed list, one short line, a day if he likes. The man decides; no reason is asked.
     A task he finished without saying so still reads "He said yes" here. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { enhance } from '$lib/enhance';
  import type { SubmitFunction } from '$app/forms';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import { noAnswer } from '$lib/jobs';
  import { dayOf } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false), lost = $state(false), said = $state(''), old = $state(false), waiting = $state<Waiting>();
  let head = $state<HTMLElement>();
  let ref = $state(''); onMount(() => { ref = crypto.randomUUID(); }); // one number for one press
  const STAGE = { sent: 'Sent. He has not answered yet.', yes: 'He said yes.', no: "He passed on this one. That's his call.", told: 'He says it is done.', confirmed: 'Done. You confirmed it.' } as const;
  /** `what`: how it reads while it waits on his phone (F500) */
  const send = (done: string, what: string, fresh = false): SubmitFunction => async ({ formElement, formData, action }) => {
    const job = `task:${formData.get('task') ?? formData.get('ref')}`;
    busy = true; lost = false; said = ''; old = true; await waiting?.fresh(job);
    return async ({ result, update }) => {
      if (noAnswer(result) && await waiting?.keep(what, job, action, formData)) { if (fresh) { formElement.reset(); ref = crypto.randomUUID(); } }
      else if (result.type === 'error') lost = true; // what he wrote stays in the form
      else { old = false; await update({ reset: false }); if (result.type === 'redirect') { formElement.reset(); if (fresh) ref = crypto.randomUUID(); said = done; await tick(); head?.focus(); } }
      busy = false;
    };
  };
</script>

<svelte:head><title>Set a task · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="task" data-screen-code="GM-47" data-open={data.open}>
  <h1 tabindex="-1" bind:this={head}>Set {data.handle} a task</h1>
  <p>Something small he can do in real life. He decides. It's only active once he says yes, and he can drop it any time.</p>
  {#if lost}<p class="err" role="alert">MCSA didn't answer, so this may not have gone. When you have signal, open this page again to see.</p>
  {:else if form?.message && !old}<p class="err" role="alert">{form.message}</p>
  {:else if said}<p class="ok" role="status">{said}</p>{/if}

  <Waiting bind:this={waiting} href={page.url.pathname} words="line" />

  {#if data.tasks.length}
    <section aria-labelledby="gt-now">
      <h2 id="gt-now">What you set him</h2>
      <ul>
        {#each data.tasks as t (t.id)}
          <li class="lk-card lk-pad" data-task={t.stage}>
            <p><b>{t.kind}</b></p>
            <p>{t.line}</p>
            {#if t.day}<p class="small">By {dayOf(t.day)}</p>{/if}
            <p class="stand">{STAGE[t.stage]}</p>
            {#if t.stage === 'told'}<form method="POST" action="?/confirm" use:enhance={send('Confirmed. He can see it.', 'that you confirm he did it')}><input type="hidden" name="task" value={t.id} /><button class="lk-btn wide" disabled={busy} aria-label="Confirm he did it: {t.line}">Confirm he did it</button></form>{/if}
            <form method="POST" action="?/remove" use:enhance={send('Taken off. He is not told.', 'a task taken off')}><input type="hidden" name="task" value={t.id} /><button class="lk-btn wide ghost" disabled={busy} aria-label="{t.stage === 'sent' ? 'Take it back' : 'Take it off'}: {t.line}">{t.stage === 'sent' ? 'Take it back' : 'Take it off'}</button></form>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if data.open === 'no_messages'}<p>A task goes to him like a message, and you can't write to him here right now. When you can, you can set him one.</p>
  {:else if data.open === 'break'}<p>You're on a break. Set him one when you're back.</p>
  {:else if data.open === 'full'}<p>He has {data.most} from you. That's enough for now: take one off to set another.</p>
  {:else}
    <form method="POST" action="?/set" use:enhance={send('Sent. He sees it on his tasks page.', 'a task for him', true)} class="lk-card lk-pad">
      <input type="hidden" name="ref" value={ref} />
      <label for="gt-kind">What kind of task?</label>
      <select id="gt-kind" name="kind" required>
        <option value="" selected={!form?.kind}>Pick one</option>
        {#each data.kinds as k (k.id)}<option value={k.id} selected={form?.kind === k.id}>{k.name}</option>{/each}
      </select>
      <label for="gt-line">Your line to him</label>
      <textarea id="gt-line" name="line" rows="3" maxlength={data.letters} required aria-describedby="gt-not" defaultValue={form?.line ?? ''}></textarea>
      <p class="small" id="gt-not">Nothing about his health, medicine or treatment. That is for a professional. He can report what you write.</p>
      <label for="gt-day">By when? (you can leave this empty)</label>
      <input id="gt-day" type="date" name="day" min={data.first} max={data.last} defaultValue={form?.day ?? ''} />
      <button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Send to him'}</button>
    </form>
  {/if}
  <p>If you're worried he is not safe, a task is not the way. <a href="/help" data-sveltekit-reload>Open the help options</a>.</p>
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .task, form, section, ul { display: flex; flex-direction: column; gap: 14px; }
  form { margin: 0; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { margin: 0; display: flex; flex-direction: column; gap: 8px; }
  h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; }
  p, label, h1 { margin: 0; overflow-wrap: anywhere; }
  p, label { font-size: calc(16px * var(--lk-a)); }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .err, .ok, .stand, label { font-weight: 700; }
  textarea, #gt-day, select { width: 100%; box-sizing: border-box; min-height: 48px; padding: 10px 12px; border: 1.5px solid var(--t-muted); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font: inherit; font-size: calc(16px * var(--lk-a)); }
</style>
