<!-- GC1 — HP-01 All help numbers, from Gemini batch 01, rewritten.
     Plain crisis page: system fonts, numbers first, one-tap tel:/wa.me, honest check notes. Every number comes from
     $lib/generated/crisis-lines (docs/extracted/crisis-lines.json + overrides); none is checked until the §12.4
     re-dial. Changed from Gemini: no language buttons (they changed only the heading), no link to /help/text, no claim
     of a check. The offline help card (/help) stays the one page that works with no data and no JS. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import { crisisLines } from '$lib/generated/crisis-lines';
  import { groupCrisisLines, HELP_SAFETY, type CrisisLineItem } from '$lib/help-lines.js';
  import words from '../../../../config/help-pages.v0.json';

  const allLines = crisisLines as readonly CrisisLineItem[];
  const grouped = groupCrisisLines(allLines);
  const copy = words.hp01;

  let reading = $state(false);
  let voiceNote = $state('');

  function readAloud() {
    voiceNote = '';
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      voiceNote = copy.noVoiceNote;
      return;
    }
    window.speechSynthesis.cancel();
    reading = true;
    const intro = new SpeechSynthesisUtterance(HELP_SAFETY.checkNotes.audioUnchecked);
    const items = allLines.map((l) => new SpeechSynthesisUtterance(`${l.name}. ${l.number.replace(/[^0-9]/g, '').split('').join(' ')}.`));
    const last = items[items.length - 1];
    if (last) last.onend = () => { reading = false; };
    window.speechSynthesis.speak(intro);
    for (const u of items) window.speechSynthesis.speak(u);
  }

  function stopReading() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    reading = false;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="South African crisis, police and ambulance numbers you can tap to call. You don't need an account." /></svelte:head>

<HelpLink/>
<main class="help-plain" data-plain="" data-screen-code="HP-01">
  <h1>{copy.title}</h1>
  <p class="lead">{copy.lead}</p>

  <PlainNumbersBlock heading={copy.groups.talk} lines={grouped.talk} showCopy={true}/>
  <PlainNumbersBlock heading={copy.groups.text} lines={grouped.text} showCopy={true}/>
  <PlainNumbersBlock heading={copy.groups.danger} lines={grouped.danger} showCopy={true}/>

  <section class="panel" aria-labelledby="hp01-listen-h">
    <h2 id="hp01-listen-h">{copy.listenHeading}</h2>
    <p class="note">{HELP_SAFETY.checkNotes.audioUnchecked}</p>
    <div class="row">
      {#if reading}
        <button type="button" class="btn primary" onclick={stopReading}>{copy.stopReadingLabel}</button>
      {:else}
        <button type="button" class="btn" onclick={readAloud}>{copy.readAloudLabel}</button>
      {/if}
    </div>
    {#if voiceNote}
      <p class="note" role="status" aria-live="polite">{voiceNote}</p>
    {/if}
  </section>

  <nav class="foot" aria-label="Help navigation">
    <a class="link" href="/help/write" data-sveltekit-reload>{copy.writeLink}</a>
    <a class="link" href="/help" data-sveltekit-reload>{copy.offlineCardLink}</a>
    <a class="link" href="/help/someone-else">Someone else is in danger</a>
    <a class="link" href="/">Back to MCSA</a>
  </nav>
</main>

<style>
  .help-plain { font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; color: var(--t-text, var(--ink)); background: var(--t-page, var(--paper)); display: flex; flex-direction: column; gap: 18px; }
  h1 { margin: 8px 0 0; font-size: calc(26px * var(--access-text, 1)); line-height: 1.15; }
  h2 { margin: 0; font-size: calc(18px * var(--access-text, 1)); line-height: 1.25; }
  .lead, .note { margin: 0; font-size: calc(14.5px * var(--access-text, 1)); line-height: 1.45; color: var(--t-muted, var(--muted)); }
  .panel { padding: 14px; border: 1.5px solid var(--t-line, var(--line)); border-radius: 3px; background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  .btn { min-height: 48px; padding: 10px 16px; border: 1.5px solid var(--t-text, var(--ink)); border-radius: 3px; background: var(--t-surface); color: var(--t-text, var(--ink)); font-family: system-ui, -apple-system, sans-serif; font-size: calc(15px * var(--access-text, 1)); font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .btn.primary { background: var(--t-text, var(--ink)); color: var(--t-surface); }
  .foot { display: flex; flex-wrap: wrap; gap: 14px; padding-top: 8px; border-top: 1px solid var(--t-line, var(--line)); }
  .link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text, var(--ink)); font-size: calc(15px * var(--access-text, 1)); font-weight: 600; }
</style>
