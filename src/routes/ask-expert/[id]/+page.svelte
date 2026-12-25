<!-- HP-22 The expert's answer (MS-22 merged in). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ One question, one answer, no thread. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { KIND_NAME, when } from '$lib/ask-labels.js';
  let { data, form } = $props();
</script>

<svelte:head><title>{data.q?.answer ? 'The answer' : 'My question'} · Ask an expert</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
  <main data-screen-code="HP-22" data-state={data.q ? (data.q.answer ? 'answered' : 'waiting') : 'none'}>
    <h1>{data.q?.answer ? 'The answer' : 'My question'}</h1>
    {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
    {#if data.q}
      <section aria-labelledby="q-h">
        <h2 id="q-h">Your question</h2>
        <p class="small">To {data.q.expert ?? 'a professional who has since left MCSA'} ({KIND_NAME[data.q.type] ?? 'professional'}) · {when(data.q.askedAt)}</p>
        <p class="words">{data.q.question}</p>
      </section>
      {#if data.q.answer}
        <section aria-labelledby="a-h">
          <h2 id="a-h">The professional's answer</h2>
          <p class="small">{data.q.answeredAt ? when(data.q.answeredAt) : ''}</p>
          <p class="words" data-answer>{data.q.answer}</p>
        </section>
        <p class="small">Kept as a record. One answer, no replies. If you need more, ask a new question or book a session.</p>
        <a class="lk-btn wide" href="/ask-expert">Ask a new question</a>
        <a class="lk-btn ghost wide" href="/better-man/pros">Book a session</a>
        {#if data.q.expert}<a class="quiet" href="/ask-expert/report?who={encodeURIComponent(data.q.expert)}">Report {data.q.expert}</a>{/if}
      {:else}
        <p class="box" role="status">Waiting for an answer. We can't say how soon it comes.</p>
        <p><b>If you need someone now, don't wait for this.</b></p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
        {#if data.q.expert === null}<p>This professional has left MCSA, so this question will not be answered. Take it back, then ask someone else.</p>{/if}
        <form method="POST" action="?/takeBack">
          <p class="small">Taking it back removes your words. The professional can no longer open it.</p>
          <button type="submit" class="lk-btn ghost wide">Take my question back</button>
        </form>
      {/if}
    {:else if !data.signedIn}
      <p>Sign in to see your questions.</p>
      <a class="lk-btn wide" href="/signin">Sign in</a>
    {:else if data.down}
      <p class="box" role="alert">Your question could not be loaded. Open this page again in a moment.</p>
    {:else}
      <p class="box" role="status">That question isn't here. You may have taken it back.</p>
    {/if}
    {#if data.signedIn}<a class="quiet" href="/ask-expert/mine">See my questions</a>{/if}
  </main>
</LookPage>

<style>
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  section, form { display: flex; flex-direction: column; gap: 8px; }
  h2 { margin: 0; font-size: calc(17px * var(--lk-a)); }
  .box { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  .small { color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); }
  .words { white-space: pre-wrap; padding: 14px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
