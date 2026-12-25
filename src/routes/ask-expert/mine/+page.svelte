<!-- HP-23 My questions (first drafted by Gemini, batch 02; reviewed 19 Dec 2026). Demo questions only (not connected),
     labelled. The open count comes from the same rules module the ask screen uses. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { ASK_EXPERT_CONFIG, DEMO_QUESTIONS, MAX_OPEN_QUESTIONS } from '$lib/ask-expert.js';

  const copy = ASK_EXPERT_CONFIG.hp23;
  const TABS = [
    { value: 'all', label: 'All' },
    { value: 'waiting', label: 'Waiting' },
    { value: 'answered', label: 'Answered' }
  ];
  let tab = $state('all');
  const open = DEMO_QUESTIONS.filter((q) => q.status === 'waiting').length;
  const shown = $derived(tab === 'all' ? DEMO_QUESTIONS : DEMO_QUESTIONS.filter((q) => q.status === tab));
  const label = (s: string) => (s === 'answered' ? copy.statusAnswered : s === 'withdrawn' ? copy.statusWithdrawn : copy.statusWaiting);
</script>

<svelte:head><title>{copy.title} · Ask an expert</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="HP-23">
    <p class="lk-label demo-chip" role="note">Demo data · not connected</p>
    <h1>{copy.title}</h1>
    <p class="lede">{open} of {MAX_OPEN_QUESTIONS} open. {copy.capLine}</p>
    <a class="primary" href="/ask-expert">{copy.askCta}</a>

    <div class="lk-seg" role="group" aria-label="Show questions">
      {#each TABS as t (t.value)}
        <button type="button" aria-pressed={tab === t.value} onclick={() => (tab = t.value)}>{t.label}</button>
      {/each}
    </div>

    {#if shown.length === 0}
      <EmptyState icon="message-square-text" text={copy.emptyText} />
    {:else}
      <ul class="list">
        {#each shown as q (q.id)}
          <li class="panel">
            <p class="small">{q.proType} · {label(q.status)}</p>
            <p>{q.question}</p>
            <a class="ghost" href="/ask-expert/{q.id}">{q.status === 'answered' ? 'Read the answer' : 'View the question'}</a>
          </li>
        {/each}
      </ul>
    {/if}
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .lk-seg { display: flex; flex-wrap: wrap; gap: 8px; }
  .lk-seg button[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
</style>
