<!-- N93 · Weekly look-back [D] (Screens List §3; Δ095, Δ123). Reviewed and rebuilt from Gemini batch 13, 19 Dec 2026.
     The first two questions of the reflection pattern ("What did you do?" · "What happened?") → Save / Skip. Answers are kept
     ENCRYPTED on this phone in his journal (journal-store.js: one entry per answered question, the question as its prompt),
     so he sees them again in /journal. Gemini's version kept them in plain localStorage (rule 9). No Man Power here. The
     same on-phone heavy-words check as the journal may show him a help card; nothing is sent, flagged or read by anyone.
     Save waits for the page's code (K5/K6 early-tap guard). Not built: "his week at a glance". -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { journalCheck } from '$lib/journal.js';
  import { addEntry } from '$lib/journal-store.js';

  const Q1 = 'What did you do this week?';
  const Q2 = 'What happened?';
  let didWhat = $state('');
  let happened = $state('');
  let mounted = $state(false);
  let saving = $state(false);
  let saved = $state(false);
  let status = $state('');
  let card = $state<ReturnType<typeof journalCheck>['card']>(null);
  let kept = $state<string[]>([]); // questions already in the journal, so a second try never writes one twice
  onMount(() => { mounted = true; });

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (saving) return;
    const answers = [[Q1, didWhat], [Q2, happened]].filter(([, a]) => a.trim());
    if (!answers.length) { status = 'Answer one of the two, or skip it this week.'; return; }
    saving = true;
    try {
      for (const [prompt, text] of answers) if (!kept.includes(prompt)) { await addEntry({ prompt, text }); kept.push(prompt); }
      card = journalCheck(answers.map(([, a]) => a).join(' ')).card; // on this phone only; never stored
      saved = true;
      status = 'Saved on this phone, in your journal.';
    } catch {
      status = kept.length ? 'Your first answer is in your journal. The second is not saved yet. Try again.' : "Couldn't save on this phone. Your words are still in the boxes.";
    } finally { saving = false; }
  }
</script>

<svelte:head><title>Weekly look-back · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="lookback" data-screen-code="N93" data-saved={saved ? 'true' : 'false'}>
  <h1>Weekly look-back</h1>
  <p class="lede">Two quiet questions about your week. Kept on this phone, encrypted. Only you see them.</p>

  {#if !saved}
    <form onsubmit={save} novalidate>
      <label for="lb-did">{Q1}</label>
      <textarea id="lb-did" rows="3" maxlength="300" readonly={kept.includes(Q1)} bind:value={didWhat}></textarea>
      <label for="lb-happened">{Q2}</label>
      <textarea id="lb-happened" rows="3" maxlength="300" bind:value={happened}></textarea>
      <button type="submit" class="lk-btn wide" disabled={!mounted || saving}>{saving ? 'Saving…' : 'Save on this phone'}</button>
      <a class="lk-btn ghost wide" href="/better-man">Skip this week</a>
    </form>
  {/if}

  <p class="status" role="status" aria-live="polite">{status}</p>

  {#if card}
    <aside class="card" data-plain="" aria-labelledby="heavy-title">
      <p id="heavy-title" class="card-title">{card.title}</p>
      <p>{card.note}</p>
      <a href={card.href} data-sveltekit-reload>{card.helpLabel}</a>
    </aside>
  {/if}

  {#if saved}
    <div class="acts">
      <a class="lk-btn wide" href="/journal">Open my journal</a>
      <a class="lk-btn ghost wide" href="/better-man/plans">My plans</a>
    </div>
  {/if}
</main>
</LookPage>

<style>
  .lookback { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 10px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .status { margin: 0; min-height: 1.2em; font-weight: 600; }
  .card { border: 2px solid var(--t-text); border-radius: var(--lk-radius-btn); padding: 12px 14px; font-family: system-ui, sans-serif; }
  .card p { margin: 0 0 6px; }
  .card-title { font-weight: 700; }
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  button:disabled { cursor: wait; }
</style>
