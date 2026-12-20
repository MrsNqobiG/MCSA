<!-- HP-21 Question sent (first drafted by Gemini, batch 02; reviewed 19 Dec 2026). A PREVIEW: Ask an expert is not
     connected, so no question can have been sent. The page says so; it never claims a send. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ASK_EXPERT_CONFIG } from '$lib/ask-expert.js';

  const copy = ASK_EXPERT_CONFIG.hp21;
  const raw = $derived(page.url.searchParams.get('state'));
  const state = $derived(raw === 'queued' || raw === 'overdue' ? raw : 'sent');
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-21" data-question-state={state}>
    <p class="lk-label demo-chip" role="note">Preview · not connected</p>
    <h1>{copy.title}</h1>
    <p class="note" role="note">{copy.previewNote}</p>
    <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>

    <section class="panel">
      {#if state === 'queued'}
        <p class="headline">{copy.queuedHeadline}</p>
      {:else if state === 'overdue'}
        <p class="headline">{copy.overdueHeadline}</p>
      {:else}
        <p class="headline">{copy.sentHeadline}</p>
      {/if}
      <p class="small">{copy.expectedWait}</p>
    </section>

    {#if state === 'overdue'}<a class="primary" href="/bookings">{copy.bookSessionLabel}</a>{/if}
    <a class="ghost" href="/ask-expert/mine">{copy.myQuestionsLabel}</a>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .note { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .headline { margin: 0; font-weight: 700; }
  .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
