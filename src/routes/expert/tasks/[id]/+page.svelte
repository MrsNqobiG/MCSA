<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { dayOf } from '$lib/sa-time';
  let { data, form } = $props();
  const STAGE = { sent: 'Sent. He has not answered.', yes: 'He said yes.', no: "He passed on it. That's his call.", told: 'He did it, and told you.', confirmed: 'He did it, and you confirmed it.' };
  const DONE: Record<string, string> = { sent: 'Sent. He decides.', removed: 'Taken off, on your side and on his.', confirmed: 'Confirmed. He is told.' };
</script>

<!-- PR-50 Set a task (F360). ⟦CLINICIAN-UNSIGNED⟧ (what a task may be) ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Set a task</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-50">
  <h1>Set a task</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>
  {:else if data.done && DONE[data.done]}<p class="box" role="status">{DONE[data.done]}</p>{/if}
  {#if data.down}<p class="box" role="alert">This page could not be loaded. {form?.line ? 'Your words are below.' : 'Open it again in a moment.'}</p>
  {:else}
    <p>For {data.handle}. He decides. It's only active once he says yes, and he can drop it any time.</p>
    <h2>What he has from you</h2>
    {#if data.tasks.length}
      <ul class="plain">{#each data.tasks as t (t.id)}
        <li data-task={t.stage}><h3>{t.kind}</h3><p class="words">{t.line}</p>{#if t.day}<p>By {dayOf(t.day)}, if it suits him.</p>{/if}<p><b>{STAGE[t.stage]}</b></p>
          {#if t.stage === 'told'}<form method="POST" action="?/confirm"><input type="hidden" name="task" value={t.id} /><button aria-label="Confirm that he did it: {t.line}">Confirm that he did it</button></form>{/if}
          <form method="POST" action="?/remove"><input type="hidden" name="task" value={t.id} /><button class="ghost" aria-label="Take it off: {t.line}">Take it off</button></form></li>
      {/each}</ul>
    {:else}<p>Nothing yet.</p>{/if}
  {/if}
  {#if data.full && !data.down}<p>He has {data.most} from you. Take one off to set another.</p>{#if form?.line}<label class="fields">What you wrote. It is not kept here when you leave.<textarea rows="3" readonly>{form.line}</textarea></label>{/if}
  {:else if !data.down || form?.line}
    <h2>A new task</h2>
    <form method="POST" action="?/set" class="fields">
      <label>What kind<select name="kind" required><option value="">Pick one</option>{#each data.kinds as k (k.id)}<option value={k.id} selected={form?.kind === k.id}>{k.name}</option>{/each}</select></label>
      <label for="line">One short line</label>
      <p id="hint">{data.hint}</p>
      <input id="line" name="line" required maxlength={data.letters} value={form?.line ?? ''} aria-describedby="hint" autocomplete="off" />
      <label>By when, if you want<input type="date" name="day" min={data.first} max={data.last} value={form?.day ?? ''} /></label>
      <p>You hear if he says yes or no. You hear that he did it only if he tells you.</p>
      <button>Send to him</button>
    </form>
  {/if}
  <a class="back" href="/expert/tasks">Everybody in your care</a>
  <a class="back" href="/expert/bookings">Your sessions and requests</a>
</main>

<style>
  .plain-page ul.plain { gap: 0; }
  .plain-page ul.plain li { border-top: 1px solid var(--line); padding: 8px 0 12px; }
  .words { overflow-wrap: anywhere; }
</style>
