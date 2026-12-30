<!-- HP-20 Ask an expert: write a question. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ Plain voice (an expert surface).
     A plain form: it works before the page's code runs and with JavaScript off. The store decides everything
     (src/lib/server/ask-expert.ts); the consent words are shown exactly as config/ask-expert.v0.json has them. -->
<script lang="ts">
  import { tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import { CONSENT, KIND_NAME, MAX_LETTERS } from '$lib/ask-labels.js';
  let { data, form } = $props();
  const to = $derived(form?.to ?? data.to);
  /** F139: words that came back unsent get their box in every state of this page, also when it could not load or nobody can be asked */
  const words = $derived(form?.text ?? '');
  const canSend = $derived(data.down ? !!to : data.pros.length > 0);
  const waiting = (kind: string) => data.openKinds.includes(kind);
  // No signal that the phone knows of: say so and keep his words, where the browser would show its own error page and
  // might lose them. A phone that wrongly thinks it has signal still sends the plain form; the server answers either way.
  let noSignal = $state(false);
  function check(e: SubmitEvent) {
    noSignal = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (noSignal) { e.preventDefault(); void tick().then(() => document.getElementById('ask-offline')?.focus()); } // shown first, then focused
  }
</script>

<svelte:head><title>Ask an expert · Men's Conference SA</title></svelte:head>

<HelpLink />
<PlainForms />
<LookPage>
  <main data-screen-code="HP-20">
    <h1>Ask an expert</h1>
    <p class="lede">One question to one professional you pick. They answer once, in writing. This is not a chat.</p>
    <div class="now">
      <p><b>This is not for right now.</b> Nobody is watching for new questions, and we can't say how soon an answer comes. If you need someone now, call.</p>
      <PlainNumbersBlock heading="Need help right now? Call." showCopy={false} />
    </div>

    {#if form?.message}<p class="box" role="alert" id="ask-said">{form.message}</p>{/if}

    {#if !data.signedIn}
      <p>Sign in to ask a question. The numbers above need no account.</p>
      {#if form?.text}<p>What you wrote:</p><p class="words">{form.text}</p>{/if}
      <a class="lk-btn wide" href="/signin">Sign in</a>
    {:else if data.down && !words}
      <p class="box" role="alert">This page could not be loaded, so we can't show who you can ask. Nothing was sent. Open it again in a moment.</p>
      <a class="lk-btn ghost wide" href="/ask-expert">Try again</a>
    {:else if data.pros.length === 0 && !words}
      <p class="box" role="status" data-empty>No professional can be asked yet. When one is verified, you can pick them here.</p>
    {:else}
      <form method="POST" novalidate onsubmit={check}>
        <input type="hidden" name="ref" value={form?.ref || data.ref} />
        {#if data.down}
          <input type="hidden" name="to" value={to} />
          <p class="box">The rest of this page could not be loaded.{to ? ` Your question is still for ${to}.` : ''}</p>
        {:else if data.pros.length === 0}
          <p class="box" data-empty>No professional can be asked now. Copy your words if you want to keep them: they are not kept here when you leave.</p>
        {:else}
        <fieldset>
          <legend>Who should answer?</legend>
          <p class="small">Each one is verified by MCSA staff. You can have one question waiting with each kind of professional, and 3 in all.</p>
          {#each data.pros as p (p.handle)}
            <label class="pick">
              <input type="radio" name="to" value={p.handle} checked={to === p.handle} required />
              <span><b>{p.handle}</b><small>{p.profession} · Verified{p.languages.length ? ' · ' + p.languages.join(', ') : ''}{waiting(p.kind) ? ` · You have a question waiting with a ${KIND_NAME[p.kind] ?? p.profession}` : ''}</small></span>
            </label>
          {/each}
        </fieldset>
        {/if}

        <div class="fld">
          <label for="ask-text">Your question</label>
          <span class="small" id="ask-hint">Plain words are enough. Up to {MAX_LETTERS} letters.</span>
          <textarea id="ask-text" name="text" rows="6" maxlength={MAX_LETTERS} required aria-describedby={form?.message ? 'ask-hint ask-said' : 'ask-hint'}>{words}</textarea>
        </div>

        {#if canSend}
        <label class="pick yes">
          <input type="checkbox" name="yes" required />
          <span><b>{CONSENT.yes}</b><small>{CONSENT.wording}</small></span>
        </label>
        <p class="small">Your question and its answer are kept as a record. No AI reads or sorts them. How long they are kept is not decided yet; the privacy page says so too.</p>
        <p class="box" id="ask-offline" role="alert" tabindex="-1" hidden={!noSignal}>{noSignal ? 'Not sent: your phone has no signal. Your words are still in the box. Send it again when you have signal.' : ''}</p>
        <button type="submit" class="lk-btn wide">Send question</button>
        {/if}
      </form>
    {/if}

    {#if data.signedIn}<a class="quiet" href="/ask-expert/mine">See my questions</a>{/if}
  </main>
</LookPage>

<style>
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .now { display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .box { padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 600; }
  form { display: flex; flex-direction: column; gap: 20px; }
  .fld { display: flex; flex-direction: column; gap: 7px; }
  .fld label { font-weight: 600; }
  fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  legend { padding: 0 0 6px; font-weight: 700; }
  .pick { display: flex; gap: 12px; align-items: flex-start; min-height: 48px; padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); cursor: pointer; }
  .pick input { flex: none; width: 24px; height: 24px; margin: 0; accent-color: var(--t-text); }
  .pick span { min-width: 0; display: flex; flex-direction: column; gap: 3px; overflow-wrap: anywhere; }
  .pick small, .small { color: var(--t-muted); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; overflow-wrap: anywhere; }
  .pick:has(input:focus-visible) { outline: 2px solid var(--t-text); outline-offset: 2px; }
  .words { white-space: pre-wrap; padding: 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
