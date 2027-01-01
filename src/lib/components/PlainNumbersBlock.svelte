<!-- GC1 — from Gemini batch 01, rewritten: the plain crisis numbers block (no "Send a text" link: /help/text was
     not brought in; every line keeps its "not yet checked" note).
     LOCKED rules: plain system fonts, high contrast, numbers first, one-tap tel:/wa.me (no confirm sheet, Δ097),
     honest check notes (Δ195), honest Δ096 audio note, zero typed helpline numbers, zero external UI library. -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import { copied } from './copy-state.svelte';
  import { crisisLines } from '$lib/generated/crisis-lines';
  import { checkNoteForLine, HELP_SAFETY, type CrisisLineItem } from '$lib/help-lines.js';

  let {
    lines = crisisLines as readonly CrisisLineItem[],
    heading = 'Talk to someone now',
    showCopy = true,
    showAudioNote = false
  }: {
    lines?: readonly CrisisLineItem[];
    heading?: string;
    showCopy?: boolean;
    showAudioNote?: boolean;
  } = $props();

  // L999: one "Copied" and one status line for the whole page, however many blocks it has
  const me = $props.id();
  const rowKey = (line: CrisisLineItem) => `${me} ${line.href}`;
  onDestroy(() => { if (copied.block === me) Object.assign(copied, { key: '', message: '', block: '', tap: copied.tap + 1 }); });

  async function copyNumber(line: CrisisLineItem) {
    const tap = copied.tap + 1;
    Object.assign(copied, { key: '', message: '', block: me, tap });
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(line.number); ok = true; }
    } catch { /* refused: he is told below */ }
    if (copied.tap !== tap) return; // he has tapped another number since: that one has the word now
    copied.key = ok ? rowKey(line) : '';
    copied.message = ok ? `${line.name}: ${HELP_SAFETY.hp01.copiedLabel}.` : HELP_SAFETY.hp01.copyFailedLabel;
  }
</script>

<section class="plain-numbers" data-plain="" aria-label={heading}>
  {#if heading}
    <h2 class="pn-head">{heading}</h2>
  {/if}

  <ul class="pn-list">
    {#each lines as line (line.href)}
      <li class="pn-item">
        <a
          class="pn-call"
          href={line.href}
          rel={line.href.startsWith('https://') ? 'noopener noreferrer' : undefined}
        >
          <span class="pn-txt">
            <span class="pn-name">{line.name}</span>
            <span class="pn-what">{line.what}</span>
            <span class="pn-check">{checkNoteForLine(line)}</span>
          </span>
          <span class="pn-num">{line.number}</span>
        </a>
        {#if showCopy}
          <div class="pn-tools">
            <button type="button" class="pn-copy" onclick={() => copyNumber(line)}>
              {copied.key === rowKey(line) ? HELP_SAFETY.hp01.copiedLabel : HELP_SAFETY.hp01.copyLabel}
            </button>
          </div>
        {/if}
      </li>
    {/each}
  </ul>

  {#if copied.block === me && copied.message}
    <p class="pn-status" role="status" aria-live="polite">{copied.message}</p>
  {/if}

  {#if showAudioNote}
    <p class="pn-audio-note" role="note">{HELP_SAFETY.checkNotes.audioUnchecked}</p>
  {/if}
</section>

<style>
  .plain-numbers { font-family: system-ui, -apple-system, sans-serif; color: var(--t-text, var(--ink)); display: flex; flex-direction: column; gap: 10px; }
  .pn-head { margin: 0; font-size: calc(18px * var(--access-text, 1)); line-height: 1.25; font-weight: 700; }
  .pn-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .pn-item { border: 1.5px solid var(--t-line, var(--line)); border-radius: 3px; background: var(--t-surface); display: flex; flex-direction: column; }
  .pn-call { min-height: 56px; padding: 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--t-text, var(--ink)); text-decoration: none; flex-wrap: wrap; }
  .pn-txt { flex: 1 1 160px; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .pn-name { font-weight: 700; font-size: calc(15.5px * var(--access-text, 1)); line-height: 1.3; }
  .pn-what { font-size: calc(13.5px * var(--access-text, 1)); line-height: 1.4; color: var(--t-muted, var(--muted)); }
  .pn-check { font-size: calc(12.5px * var(--access-text, 1)); line-height: 1.35; color: var(--t-muted, var(--muted)); }
  .pn-num { flex: none; font-weight: 700; font-size: calc(16px * var(--access-text, 1)); white-space: nowrap; }
  .pn-tools { border-top: 1px solid var(--t-wash, var(--wash)); padding: 4px 10px; display: flex; flex-wrap: wrap; gap: 8px; }
  .pn-copy { min-height: 48px; padding: 0 12px; border: 0; background: transparent; color: var(--t-text, var(--ink)); font-family: system-ui, -apple-system, sans-serif; font-size: calc(14px * var(--access-text, 1)); font-weight: 600; text-decoration: underline; display: inline-flex; align-items: center; cursor: pointer; }
  .pn-status, .pn-audio-note { margin: 0; font-size: calc(13.5px * var(--access-text, 1)); line-height: 1.45; color: var(--t-muted, var(--muted)); }
</style>
