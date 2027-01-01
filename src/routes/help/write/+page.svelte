<!-- N23 Write instead of calling (F82, piece 2 of the help-screen plan). MCSA sends nothing: each link opens his own phone's app
     with words he can change. No source says any listed line takes SMS, so the SMS goes to someone he picks himself and the
     page says why. Numbers come from $lib/generated/crisis-lines only. Words: config/help-pages.v0.json n23, unsigned. -->
<script lang="ts">
  import { crisisLines } from '$lib/generated/crisis-lines';
  import { checkNoteForLine, isTextLine, type CrisisLineItem } from '$lib/help-lines.js';
  import words from '../../../../config/help-pages.v0.json';
  const copy = words.n23;
  const lines = crisisLines as readonly CrisisLineItem[];
  const text = encodeURIComponent(copy.lineMessage);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

{#if import.meta.env.SSR}
<main class="w" data-plain="" data-screen-code="N23">
  <a class="b" href="/help">{copy.numbers}</a>
  <h1>{copy.title}</h1>
  <p>{copy.lead}</p>
  <h2>{copy.lineHeading}</h2>
  {#each lines.filter(isTextLine) as l (l.href)}
    <a class="b" href="{l.href}?text={text}" rel="noopener noreferrer"><span>{l.name}<small>{l.what} {checkNoteForLine(l)}</small></span><b>{l.number}</b></a>
  {/each}
  <p class="q">“{copy.lineMessage}”</p>
  <p>{copy.lineNote}</p>
  <h2>{copy.smsHeading}</h2>
  <p>{copy.smsNote}</p>
  <!-- "?&body=" is read by both Android and iPhone -->
  <a class="b" href="sms:?&body={encodeURIComponent(copy.smsMessage)}">{copy.smsLabel}</a>
  <p class="q">“{copy.smsMessage}”</p>
  <h2>{copy.callHeading}</h2>
  {#each lines.filter((l) => !isTextLine(l)) as l (l.href)}
    <a class="b" href={l.href}><span>{l.name}<small>{l.what} {checkNoteForLine(l)}</small></span><b>{l.number}</b></a>
  {/each}
  <a class="b" href="/">{copy.back}</a>
</main>
{/if}

<style>
  .w { font: calc(16px * var(--access-text, 1))/1.45 system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; display: flex; flex-direction: column; gap: 12px; color: var(--t-text, var(--ink)); background: var(--t-surface); overflow-wrap: anywhere; }
  h1, h2, p { margin: 0; }
  h1 { font-size: calc(26px * var(--access-text, 1)); line-height: 1.15; }
  h2 { font-size: calc(18px * var(--access-text, 1)); margin-top: 8px; }
  .b { min-height: 48px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; padding: 10px 14px; border: 1.5px solid var(--t-text, var(--ink)); border-radius: 3px; color: inherit; font-weight: 600; text-decoration: none; }
  .b span { flex: 1 1 150px; }
  small { display: block; font-size: calc(14px * var(--access-text, 1)); font-weight: 400; }
  .q { padding: 0 14px; font-style: italic; }
</style>
