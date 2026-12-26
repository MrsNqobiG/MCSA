<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- Batch 14 · N12 Events and conferences: propose a crew link-up [P] (Gemini labelled it BM-22, REMOVED in the spec).
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast).
     Enforces public-venue tick, guide/mod approval before posting, zero GPS, deterministic heavy-words offer (display only: it offers help, it decides nothing).
     Reviewed 19 Dec: no link-up endpoint exists, so nothing is sent and the page says so; submit waits for mount. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { validateLinkupProposal } from '$lib/better-man-more.js';

  let venue = $state('');
  let when = $state('');
  let value = $state('');
  let isPublicVenue = $state(false);
  let errorText = $state('');
  let submitted = $state(false);

  const heavyDraft = $derived(hasHeavyWordsInText(`${venue} ${value}`));
  const noteProps = $derived({
    name: 'linkupNote',
    label: 'Optional short note for your crew',
    hint: 'Keep out private addresses or phone numbers (up to 240 characters).',
    multiline: true,
    maxlength: 240,
    error: errorText || undefined
  });

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    errorText = '';
    const check = validateLinkupProposal({ venue, when, note: value, isPublicVenue });
    if (!check.ok) {
      if (check.reason === 'public_venue_required') errorText = 'Confirm that the meeting spot is a safe public venue first.';
      else if (check.reason === 'bad_venue') errorText = 'Enter a public venue name (4 to 120 characters).';
      else if (check.reason === 'bad_when') errorText = 'Enter a day and time (4 to 80 characters).';
      else errorText = 'Keep your optional note under 240 characters.';
      return;
    }
    submitted = true;
    toast('Demo only: nothing was sent to your crew guide.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>Propose a crew link-up · Events</title></svelte:head>

{#snippet heavyCard()}
  <aside class="heavy-offer" data-plain="" aria-label="Help is available">
    <p>Those words sound heavy. Real human help is one tap away right now.</p>
    <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
  </aside>
{/snippet}

<HelpLink/>
<LookPage>
  <main class="new-lu lk-open" data-screen-code="N12" data-submitted={submitted ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Propose a crew link-up</h1>
    <p class="lede">
      Nobody gets this yet: it is only an example. When it is connected, your crew guide or a moderator will check each link-up first. Public venues only.
    </p>

    {#if submitted}
      <section class="panel" role="status" aria-live="polite">
        <p class="body"><strong>Demo only: not sent.</strong> When this is connected, your crew guide checks it before it appears on the crew board.</p>
        {#if heavyDraft}{@render heavyCard()}{/if}
        <a class="lk-btn wide" href="/events/linkups">Back to Crew link-ups</a>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handleSubmit} novalidate>
        <label class="lab" for="bm22-venue">Public venue name</label>
        <input
          id="bm22-venue"
          name="venue"
          maxlength={120}
          placeholder="e.g. Public coffee shop near the library"
          required
          bind:value={venue}
        />

        <label class="lab" for="bm22-when">Day and time</label>
        <input
          id="bm22-when"
          name="when"
          maxlength={80}
          placeholder="e.g. Saturday 09:30"
          required
          bind:value={when}
        />

        <label class="tick">
          <input type="checkbox" name="publicVenue" bind:checked={isPublicVenue}/>
          <span>This is a public, accessible venue (never a private home) with zero alcohol pressure.</span>
        </label>

        <Field bind:value {...noteProps}/>

        {#if heavyDraft}{@render heavyCard()}{/if}

        <button type="submit" class="lk-btn wide" disabled={!mounted}>Send to crew guide for approval</button>
        <a class="lk-btn ghost wide" href="/events/linkups">Cancel</a>
      </form>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .new-lu { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .lab { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  input:not([type='checkbox']) { min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 500 calc(15px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); }
  .tick { display: flex; gap: 10px; align-items: flex-start; min-height: 48px; font-size: calc(14px * var(--lk-a)); line-height: 1.45; cursor: pointer; }
  .tick input { width: 22px; height: 22px; flex: none; margin-top: 2px; accent-color: var(--t-text); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .heavy-offer .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
