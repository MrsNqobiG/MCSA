<!-- N9 Report sheet, with MS-15 "Report sent" as its own success state (Batch 06/08, reviewed 19 Dec 2026).
     The report is REAL: POST /api/reports { kind, ref, reason } (src/lib/server/reports.ts — the moderators' abuse
     queue), with a 12-second timeout. It says "sent" only when the server answers ok; every other answer says nothing
     was sent. A screen that does not pass `ref` (the post id, or the member's handle) cannot send, and the sheet says
     so instead of pretending. A worry about someone's safety is never a report (two queues, CLAUDE.md §8 M6): the
     sheet points to /worried instead. Gemini's version only closed the sheet and called onSubmitted — nothing was sent. -->
<script lang="ts">
  import Icon from '$lib/look/Icon.svelte';
  import { Sheet, Field } from '$lib/look/kit/index.js';
  import { REPORT_CATEGORIES, buildReportReason, reportOutcome } from '$lib/safety-tools.js';

  let {
    open = $bindable(false),
    kind = 'post',
    ref = null,
    targetHandle = '',
    onSubmitted
  }: {
    open?: boolean;
    kind?: 'post' | 'member' | 'dm' | 'shoutout';
    ref?: string | null;
    targetHandle?: string;
    onSubmitted?: (category: string) => void;
  } = $props();

  const NOTE_MAX = 200; // the longest rule label plus this stays inside the server's 300 characters
  let category = $state('');
  let value = $state('');
  let errorText = $state('');
  let busy = $state(false);
  let result = $state<ReturnType<typeof reportOutcome> | null>(null);

  const sheetProps = {
    title: 'Report a rule break',
    description: 'Reports go to MCSA moderators. The person you report is never told who reported.'
  };
  const fieldProps = $derived({
    name: 'reportNote',
    label: kind === 'dm' ? 'What did he write? Moderators cannot see your messages' : 'Optional brief note for moderators',
    multiline: true,
    maxlength: NOTE_MAX,
    error: errorText || undefined
  });

  function pickCategory(id: string) {
    category = id;
    errorText = '';
  }

  async function submitReport(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !ref) return;
    errorText = '';
    const reason = buildReportReason(category, value);
    if (!reason) {
      errorText = 'Pick the rule break that fits best above.';
      return;
    }
    busy = true;
    result = null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let status: number | null = null;
    let body: unknown = null;
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, ref, reason }),
        signal: ctrl.signal
      });
      status = res.status;
      body = await res.json().catch(() => null);
    } catch {
      status = null;
    } finally {
      clearTimeout(timer);
      busy = false;
    }
    result = reportOutcome(status, body);
    if (result.state === 'sent') {
      const chosen = category;
      category = '';
      value = '';
      onSubmitted?.(chosen);
    }
  }
</script>

<Sheet bind:open {...sheetProps}>
  {#if result?.state === 'sent'}
    <div class="rep" data-screen-code="MS-15" role="status" aria-live="polite">
      <p class="ok">{result.line}</p>
      {#if targetHandle}
        <a class="lk-btn ghost wide" href="/safety/block?handle={encodeURIComponent(targetHandle)}">Also block @{targetHandle}?</a>
      {/if}
      <button type="button" class="lk-btn wide" onclick={() => { open = false; result = null; }}>Close</button>
    </div>
  {:else}
    <div class="rep" data-screen-code="N9">
      <aside class="worry-split" aria-label="Worried a brother is not safe?">
        <p class="ws-h">Worried a brother is not safe?</p>
        <p class="ws-p">A report is for rule breaks. If you are worried about him, don't report him.</p>
        <a class="lk-btn ghost wide" href="/worried" data-action="n9.worried">
          <Icon name="heart-handshake" size={16}/> <span>I'm worried about him</span>
        </a>
      </aside>

      {#if !ref}
        <p class="err" role="note">Reporting isn't connected on this screen yet. Nothing here can be sent.</p>
      {/if}

      <form class="lk-form" onsubmit={submitReport} novalidate>
        <fieldset class="cats">
          <legend>What rule was broken?</legend>
          {#each REPORT_CATEGORIES as c (c.id)}
            <button type="button" class="cat" aria-pressed={category === c.id} onclick={() => pickCategory(c.id)}>{c.label}</button>
          {/each}
        </fieldset>

        <Field bind:value {...fieldProps}/>

        {#if result}
          <p class="err" role="alert">{result.line}</p>
          {#if result.state === 'signed_out'}
            <a class="lk-btn ghost wide" href="/signin">Sign in</a>
          {/if}
        {/if}

        <button type="submit" class="lk-btn wide" disabled={!ref || busy}>{busy ? 'Sending…' : 'Send report'}</button>
      </form>
    </div>
  {/if}
</Sheet>

<style>
  .rep { display: flex; flex-direction: column; gap: 14px; }
  .lk-form { display: flex; flex-direction: column; gap: 14px; }
  .worry-split { padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); box-shadow: inset 3px 0 0 var(--w-ember); display: flex; flex-direction: column; gap: 8px; }
  .ws-h { margin: 0; font-weight: 700; font-size: calc(14.5px * var(--lk-a)); color: var(--t-text); }
  .ws-p { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .worry-split a { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .cats { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .cats legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .cat { min-height: 48px; padding: 10px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .cat[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .ok { margin: 0; font-weight: 700; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .err { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); background: var(--t-wash); box-shadow: inset 3px 0 0 var(--t-text); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .lk-btn:disabled { opacity: 0.6; }
</style>
