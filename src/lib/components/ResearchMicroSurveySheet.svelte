<!-- ST-26 Research prompt (micro-survey) — a DEMO preview only (reviewed from a Gemini batch-10 handback, 19 Dec 2026).
     Kit Sheet: one short question, equal Send and one-tap Skip, "Skipping changes nothing.", Leave study link.
     No study is running and no ethics approval exists: the sheet says so, and it sends nothing itself —
     onSend only hands the choice to the page. Research is consent-gated data use (CLAUDE.md §2/§5): a real
     prompt needs a consent-gated server route that does not exist yet. -->
<script lang="ts">
  import { Sheet } from '$lib/look/kit/index.js';

  let {
    open = $bindable(false),
    studyId = 'study-pilot-demo',
    studyName = 'Demo study (synthetic)',
    question = 'Did anything make it easier to show up this week? (sample question)',
    options = ['Talking with a brother', 'A quiet 2-minute tool', 'Nothing in particular'],
    onSend,
    onSkip
  }: {
    open?: boolean;
    studyId?: string;
    studyName?: string;
    question?: string;
    options?: readonly string[];
    onSend?: (answer: string) => void;
    onSkip?: () => void;
  } = $props();

  let picked = $state('');

  const sheetProps = $derived({
    title: studyName,
    description: 'Demo preview — no study is running yet, and this answer is not sent anywhere.'
  });

  function sendAnswer() {
    if (!picked) return;
    const chosen = picked;
    picked = '';
    open = false;
    onSend?.(chosen);
  }

  function skipPrompt() {
    picked = '';
    open = false;
    onSkip?.();
  }
</script>

<Sheet bind:open {...sheetProps}>
  <div class="ms-body" data-screen-code="ST-26">
    <p class="q">{question}</p>

    <div class="opts" role="radiogroup" aria-label={question}>
      {#each options as opt (opt)}
        <button
          type="button"
          class="opt"
          role="radio"
          aria-checked={picked === opt}
          onclick={() => (picked = opt)}
        >
          {opt}
        </button>
      {/each}
    </div>

    <div class="row">
      <button
        type="button"
        class="lk-btn"
        data-action="st26.send"
        disabled={!picked}
        onclick={sendAnswer}
      >
        Send
      </button>
      <button type="button" class="lk-btn ghost" data-action="st26.skip" onclick={skipPrompt}>
        Skip
      </button>
    </div>

    <p class="meta">Skipping changes nothing. Help never depends on answering.</p>
    <a class="leave-link" href="/settings/research/leave?study={encodeURIComponent(studyId)}" onclick={() => (open = false)}>
      Leave this study
    </a>
  </div>
</Sheet>

<style>
  .ms-body { display: flex; flex-direction: column; gap: 12px; }
  .q { margin: 0; font-weight: 700; font-size: calc(15.5px * var(--lk-a)); line-height: 1.4; }
  .opts { display: flex; flex-direction: column; gap: 8px; }
  .opt { min-height: 48px; padding: 10px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .opt[aria-checked='true'] { background: var(--t-text); color: var(--t-surface); }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .meta { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .leave-link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(14px * var(--lk-a)); text-decoration: underline; }
</style>
