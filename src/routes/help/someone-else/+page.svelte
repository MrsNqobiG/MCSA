<!-- GC1 — N22 Someone else is in danger, from Gemini batch 01, rewritten.
     Plain crisis page: police and ambulance first, then draft "what to say" (CLINICIAN-UNSIGNED), then the GBV row.
     Every number comes from $lib/generated/crisis-lines; none is checked until the §12.4 re-dial. Changed from
     Gemini: the pointer to an "I'm worried about him" control is gone (no such control exists in the app). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import { crisisLines } from '$lib/generated/crisis-lines';
  import { groupCrisisLines, type CrisisLineItem } from '$lib/help-lines.js';
  import words from '../../../../config/help-pages.v0.json';

  const grouped = groupCrisisLines(crisisLines as readonly CrisisLineItem[]);
  const copy = words.n22;
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title><meta name="description" content="If someone else is in danger: tap to call the police or an ambulance, and what to tell them." /></svelte:head>

<HelpLink/>
<main class="help-plain" data-plain="" data-screen-code="N22">
  <h1>{copy.title}</h1>
  <p class="lead">{copy.lead}</p>

  <PlainNumbersBlock heading="Emergency services" lines={grouped.danger} showCopy={true}/>

  <section class="panel" aria-labelledby="n22-say-h">
    <h2 id="n22-say-h">{copy.whatToSayHeading}</h2>
    <ul>
      {#each copy.whatToSay as step (step)}
        <li>{step}</li>
      {/each}
    </ul>
  </section>

  <section class="panel" aria-labelledby="n22-stay-h">
    <h2 id="n22-stay-h">{copy.cantStayHeading}</h2>
    <ul>
      {#each copy.cantStay as step (step)}
        <li>{step}</li>
      {/each}
    </ul>
  </section>

  {#if grouped.gbv.length > 0}
    <PlainNumbersBlock heading={copy.gbvHeading} lines={grouped.gbv} showCopy={true}/>
  {/if}

  <section class="panel" aria-labelledby="n22-worried-h">
    <h2 id="n22-worried-h">{copy.worriedHeading}</h2>
    <p>{copy.worried}</p>
  </section>

  <nav class="foot" aria-label="Help navigation">
    <a class="link" href="/help/numbers">See all numbers</a>
    <a class="link" href="/help" data-sveltekit-reload>Open the offline help card</a>
    <a class="link" href="/">Back to MCSA</a>
  </nav>
</main>

<style>
  .help-plain { font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 16px 16px 40px; color: var(--t-text, var(--ink)); background: var(--t-page, var(--paper)); display: flex; flex-direction: column; gap: 18px; }
  h1 { margin: 8px 0 0; font-size: calc(26px * var(--access-text, 1)); line-height: 1.15; }
  h2 { margin: 0; font-size: calc(17px * var(--access-text, 1)); line-height: 1.3; }
  .lead { margin: 0; font-size: calc(14.5px * var(--access-text, 1)); line-height: 1.45; color: var(--t-muted, var(--muted)); }
  .panel { padding: 14px 16px; border: 1.5px solid var(--t-line, var(--line)); border-radius: 3px; background: var(--t-surface); display: flex; flex-direction: column; gap: 8px; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: calc(15px * var(--access-text, 1)); line-height: 1.45; }
  .foot { display: flex; flex-wrap: wrap; gap: 14px; padding-top: 8px; border-top: 1px solid var(--t-line, var(--line)); }
  .link { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text, var(--ink)); font-size: calc(15px * var(--access-text, 1)); font-weight: 600; }
</style>
