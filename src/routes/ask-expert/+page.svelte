<!-- HP-20 Ask an expert: write a question (first drafted by Gemini, batch 02; reviewed 19 Dec 2026).
     Expert surface: plain voice. NOT CONNECTED: there is no server route for questions, so Send checks the question
     and says honestly that nothing was sent. Demo professionals only, labelled. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field, Toggle } from '$lib/look/kit/index.js';
  import {
    ASK_EXPERT_CONFIG,
    DEMO_PROS,
    PRO_TYPES,
    filterVerifiedPros,
    resolveDefaultProId,
    validateExpertQuestion,
    verifiedCouncilBadge
  } from '$lib/ask-expert.js';

  type ProType = (typeof PRO_TYPES)[number];
  const copy = ASK_EXPERT_CONFIG.hp20;

  let proType = $state<ProType>(PRO_TYPES[0]);
  let preferMan = $state(false);
  let chosen = $state('first');
  let value = $state('');
  let errorText = $state('');
  let status = $state('');
  // Send works only once this code runs: before that a tap would reload the page and lose his words (early-tap guard)
  let mounted = $state(false);
  onMount(() => (mounted = true));

  const filtered = $derived(filterVerifiedPros(DEMO_PROS, { preferMan }));
  const pros = $derived(filtered.pros.filter((p) => p.proType === proType));
  const fieldProps = $derived({
    name: 'question',
    label: copy.questionLabel,
    hint: copy.questionHint,
    multiline: true,
    maxlength: ASK_EXPERT_CONFIG.maxQuestionLength,
    required: true,
    error: errorText || undefined
  });

  function pickType(t: ProType) {
    proType = t;
    errorText = '';
    const id = resolveDefaultProId(filtered.pros.filter((p) => p.proType === t), null);
    chosen = id || 'first';
  }

  function send(e: SubmitEvent) {
    e.preventDefault();
    errorText = '';
    status = '';
    // none of his can be open: nothing is ever sent from here. The sample questions are not his.
    const check = validateExpertQuestion({ proType, question: value, openQuestions: [] });
    if (!check.ok) {
      errorText =
        check.reason === 'cap_reached' ? copy.capReachedNotice
        : check.reason === 'duplicate_pro_type' ? copy.sameTypeNotice
        : check.reason === 'too_long' ? copy.tooLongNotice
        : copy.emptyNotice;
      return;
    }
    status = ASK_EXPERT_CONFIG.notConnected;
  }
</script>

<svelte:head><title>Ask an expert · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="ask" data-screen-code="HP-20">
    <p class="lk-label demo-chip" role="note">Demo data · not connected</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    <p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>

    <form class="panel" onsubmit={send} novalidate>
      <fieldset class="grp">
        <legend>{copy.proTypeLabel}</legend>
        <div class="chips">
          {#each PRO_TYPES as t (t)}
            <button type="button" class="chip" aria-pressed={proType === t} onclick={() => pickType(t)}>{t}</button>
          {/each}
        </div>
      </fieldset>

      <Toggle bind:checked={preferMan} label={copy.preferManLabel} detail={copy.preferManDetail} />

      <fieldset class="grp">
        <legend>{copy.proPickerLabel}</legend>
        <div class="chips">
          <button type="button" class="chip" aria-pressed={chosen === 'first'} onclick={() => (chosen = 'first')}>{copy.firstAvailableLabel}</button>
          {#each pros as p (p.id)}
            <button type="button" class="chip" aria-pressed={chosen === p.id} onclick={() => (chosen = p.id)}>{p.name} · {verifiedCouncilBadge(p)}</button>
          {/each}
        </div>
      </fieldset>

      <Field bind:value {...fieldProps} />
      <p class="small">{copy.recordNotice}</p>
      <button type="submit" class="primary" disabled={!mounted}>{copy.sendLabel}</button>
    </form>

    <p class="status" role="status" aria-live="polite">{status}</p>
    <a class="ghost" href="/ask-expert/mine">See my questions</a>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 8px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font-size: calc(13.5px * var(--lk-a)); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .status { margin: 0; font-weight: 600; }
</style>
