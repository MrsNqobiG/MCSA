<!-- Batch 07 · N97 Pass it down (ask / answer) [D].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast, Icon).
     Asker marks an answer helpful (earns giver Man Power per Δ123); zero helpful counts shown; no rankings.
     Reviewed 19 Dec: demo only — questions, answers and helpful marks stay on this page and never reach the server or
     its pre-sort, so each one says "demo, not posted" instead of claiming it was posted. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import {
    CREWS_COMMUNITY,
    markAnswerHelpful,
    validatePassItDownAnswer,
    validatePassItDownQuestion
  } from '$lib/crews-community.js';

  type PidAnswer = { id: string; by: string; role: string; at: string; body: string };
  type PidQuestion = { id: string; asker: string; askedByMe: boolean; at: string; question: string; answers: PidAnswer[] };

  const copy = CREWS_COMMUNITY.n97;
  const checkIconProps = { name: 'circle-check', size: 16 };

  let value = $state('');
  let askError = $state('');
  let questions: PidQuestion[] = $state(
    copy.demoQuestions.map((q) => ({ ...q, answers: [...q.answers] }))
  );
  let helpfulMarked: Record<string, boolean> = $state({});
  let answerDrafts: Record<string, string> = $state({});

  // his words leave the box when he sends, but the way to help stays on the page
  let heavySent = $state(false);
  let heavyAnswered: Record<string, boolean> = $state({});
  const heavyAsk = $derived(heavySent || hasHeavyWordsInText(value));
  const askFieldProps = $derived({
    name: 'askQuestion',
    label: copy.askLabel,
    hint: copy.askHint,
    multiline: true,
    maxlength: 280,
    required: true,
    error: askError || undefined
  });

  function postQuestion(event: SubmitEvent) {
    event.preventDefault();
    askError = '';
    const check = validatePassItDownQuestion(value);
    if (!check.ok) {
      askError =
        check.reason === 'too_long'
          ? 'Keep your question under 280 characters.'
          : 'Write a clear question (at least 8 characters).';
      return;
    }
    questions = [
      {
        id: `pid-local-${questions.length + 1}`,
        asker: 'You',
        askedByMe: true,
        at: 'Demo, not posted',
        question: check.question,
        answers: []
      },
      ...questions
    ];
    heavySent ||= hasHeavyWordsInText(check.question);
    value = '';
    toast('Demo only: shown on this page, not posted.', { kind: 'info' });
  }

  function postAnswer(questionId: string) {
    const check = validatePassItDownAnswer(answerDrafts[questionId] ?? '');
    if (!check.ok) {
      toast('Write a short practical answer first.', { kind: 'info' });
      return;
    }
    if (hasHeavyWordsInText(check.body)) heavyAnswered[questionId] = true;
    questions = questions.map((q) =>
      q.id === questionId
        ? {
            ...q,
            answers: [
              ...q.answers,
              { id: `ans-local-${Date.now()}`, by: 'You', role: 'Brother', at: 'Demo, not posted', body: check.body }
            ]
          }
        : q
    );
    answerDrafts = { ...answerDrafts, [questionId]: '' };
    toast('Demo only: shown on this page, not posted.', { kind: 'info' });
  }

  function tapHelpful(ansId: string, askedByMe: boolean) {
    const res = markAnswerHelpful({ isAsker: askedByMe, alreadyMarked: Boolean(helpfulMarked[ansId]) });
    if (!res.ok) {
      toast('Only the brother who asked marks an answer helpful.', { kind: 'info' });
      return;
    }
    helpfulMarked = { ...helpfulMarked, [ansId]: true };
    toast('Demo only: marked on this page, not saved. Counts stay hidden and nobody is ranked.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

{#snippet heavyCard()}
  <aside class="heavy-offer" data-plain="" aria-label="Help is available">
    <p>Those words sound heavy. Nothing here is sent to anyone, but real help is one tap away.</p>
    <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
  </aside>
{/snippet}

<HelpLink/>
<LookPage>
  <main class="pid" data-screen-code="N97" data-no-counts="true">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    <form class="lk-form panel" onsubmit={postQuestion} novalidate>
      <Field bind:value {...askFieldProps}/>

      {#if heavyAsk}{@render heavyCard()}{/if}

      <button type="submit" class="lk-btn wide" disabled={!mounted}>{copy.askSubmit}</button>
    </form>

    <p class="meta">{copy.helpfulNote}</p>

    <section class="threads" aria-label="Pass it down questions and answers">
      {#each questions as q (q.id)}
        <article class="panel">
          <p class="who">@{q.asker} · {q.at}</p>
          <h2 class="q-text">{q.question}</h2>

          {#if q.answers.length === 0}
            <p class="empty-ans" role="status">{copy.emptyAnswers}</p>
          {:else}
            <ol class="answers">
              {#each q.answers as ans (ans.id)}
                <li class="ans">
                  <p class="who">@{ans.by} · {ans.role} · {ans.at}</p>
                  <p class="body">{ans.body}</p>
                  {#if q.askedByMe}
                    <button
                      type="button"
                      class="help-btn"
                      data-action="n97.helpful"
                      aria-pressed={Boolean(helpfulMarked[ans.id])}
                      onclick={() => tapHelpful(ans.id, q.askedByMe)}
                    >
                      <Icon {...checkIconProps}/>
                      <span>{helpfulMarked[ans.id] ? copy.helpfulDone : copy.helpfulLabel}</span>
                    </button>
                  {/if}
                </li>
              {/each}
            </ol>
          {/if}

          <div class="reply-box">
            <label class="sr-only" for="ans-{q.id}">Write an answer for {q.asker}</label>
            <textarea
              id="ans-{q.id}"
              rows={2}
              maxlength={800}
              placeholder="Share what worked for you…"
              bind:value={answerDrafts[q.id]}
            ></textarea>
            {#if heavyAnswered[q.id] || hasHeavyWordsInText(answerDrafts[q.id])}{@render heavyCard()}{/if}
            <button type="button" class="lk-btn sm ghost" disabled={!mounted} onclick={() => postAnswer(q.id)}>
              Add answer
            </button>
          </div>
        </article>
      {/each}
    </section>

    <p class="small"><a href="/wins">Back to Wins wall</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .pid { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .threads { display: flex; flex-direction: column; gap: 14px; }
  .who { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); font-weight: 600; }
  .q-text { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.25 var(--lk-display); }
  .empty-ans { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .answers { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .ans { padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; flex-direction: column; gap: 8px; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .help-btn { align-self: flex-start; min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: 700 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .help-btn[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .reply-box { display: flex; flex-direction: column; gap: 8px; }
  .reply-box textarea { padding: 10px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 400 calc(14.5px * var(--lk-a)) / 1.45 var(--lk-body, system-ui, sans-serif); resize: vertical; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
