<!-- HP-22 The expert's answer (first drafted by Gemini, batch 02; reviewed 19 Dec 2026). Expert surface: plain voice,
     read-only, no stickers, no reply thread. Demo questions only (not connected), labelled. An unknown id shows a plain
     "not here" line instead of silently showing another question. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ASK_EXPERT_CONFIG, DEMO_QUESTIONS, verifiedCouncilBadge } from '$lib/ask-expert.js';

  const copy = ASK_EXPERT_CONFIG.hp22;
  const record = $derived(DEMO_QUESTIONS.find((q) => q.id === page.params.id) ?? null);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-22" data-answer-state={record?.status ?? 'missing'}>
    <p class="lk-label demo-chip" role="note">Demo data · not connected</p>
    <h1>{copy.title}</h1>

    {#if !record}
      <p class="empty">{copy.notFound}</p>
    {:else}
      <section class="panel" aria-labelledby="q-h">
        <h2 id="q-h">{copy.yourQuestionHeading}</h2>
        <p>{record.question}</p>
      </section>
      <section class="panel" aria-labelledby="a-h">
        <h2 id="a-h">{copy.answerHeading}</h2>
        <p class="small">{record.proName} · {record.proType} · {verifiedCouncilBadge(record)}</p>
        {#if record.status === 'withdrawn'}
          <p role="status">{copy.withdrawnNotice}</p>
        {:else if record.status === 'waiting' || !record.answer}
          <p role="status">{copy.waitingNotice}</p>
        {:else}
          <p>{record.answer}</p>
        {/if}
        <p class="small">{copy.readOnlyNote}</p>
      </section>
      <a class="primary" href="/bookings">{copy.bookCta}</a>
    {/if}

    <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>
    <p class="small"><a href="/ask-expert/mine">Back to my questions</a></p>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
  .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
