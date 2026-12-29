<!-- GM-33, GM-44 (F438): a warning about his work as a grootman. ⟦COPY-UNREVIEWED⟧ What was written, one box for his words, and the answer when a
     person gave one. It never says who warned him, who answered, or who reported him. -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false);
  const day = (at: string) => FMT_DAY.format(new Date(at));
  const gone = "This can't be read just now. Open the page again in a moment.";
  const send = () => { busy = true; return async ({ update }: { update: (o: { reset: boolean }) => Promise<void> }) => { await update({ reset: false }); busy = false; }; };
</script>

<svelte:head><title>A warning · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-33">
  <h1>{data.warnings.length === 1 ? 'A warning' : 'Your warnings'}</h1>
  <p>A person looked at something that was reported and wrote this. No computer did. A warning does not end your role, and your men are not told. If your role is paused, it opens again when the report is decided.</p>
  {#if form?.message && !form.id}<p class="err" role="alert">{form.message}</p>{/if}
  {#each data.warnings as w (w.id)}
    <section aria-labelledby="w-{w.id}" data-stage={w.answer ? 'answered' : w.look ? 'waiting' : 'ask'}>
      <h2 id="w-{w.id}">{w.answer?.outcome === 'changes' ? 'Taken back: the warning of' : 'What was written on'} {day(w.on)}</h2>
      <p class="said">{w.note ?? gone}</p>
      {#if w.answer}
        <h3>The answer to your second look</h3>
        <p role="status"><b>{w.answer.outcome === 'changes' ? 'The warning is taken back.' : 'The warning stays.'}</b> Answered on {day(w.answer.on)}.</p>
        <p class="said">{w.answer.reason ?? gone}</p>
      {:else if w.look}
        <p role="status"><b>You asked for a second look on {day(w.look.on)}.</b> A person who did not give the warning reads it. The answer comes to this page, and you are told. We can't say how long it takes.</p>
      {/if}
      {#if w.look}<h3>What you wrote</h3><p class="said">{w.look.said ?? gone}</p>
      {:else}
        <form method="POST" use:enhance={send}>
          <h3>Ask for a second look</h3>
          <p>A person who did not give this warning reads it and answers. You can ask once, so take your time.</p>
          <input type="hidden" name="warning" value={w.id} />
          {#if form?.message && form.id === w.id}<p class="err" role="alert">{form.message}</p>{/if}
          <label for="t-{w.id}">What should they know? Leave out names, and what your men told you.</label>
          <textarea id="t-{w.id}" name="words" rows="6" required maxlength={data.most} value={form?.id === w.id ? form.kept : ''}></textarea>
          <button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Ask for a second look'}</button>
        </form>
      {/if}
    </section>
  {/each}
  <p>Please don't ask your men about it. This can sit heavy, and you don't have to carry it alone.</p>
  <p><a href="/grootman">Back to your grootman page</a></p>
</main>
</LookPage>

<style>
  .page, form, section { display: flex; flex-direction: column; gap: 14px; }
  h2, h3, p { margin: 0; }
  h3 { font-size: calc(17px * var(--lk-a)); }
  p, label { font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .said { white-space: pre-wrap; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .err { font-weight: 700; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; font-size: calc(16px * var(--lk-a)); padding: 10px; color: inherit; background: var(--t-surface); border: 1px solid var(--t-line); border-radius: 3px; }
</style>
