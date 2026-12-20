<!-- Batch 07 · N102 Shoutout compose [D].
     Built with LookPage and the kit (Field, SubmitButton, Toaster, toast).
     Pros never get shoutouts; optional reason chips with NONE pre-picked (Δ083); sent privately first (N103).
     Reviewed 19 Dec: no shoutout endpoint exists, so Send sends nothing; a shoutout that never reaches the server also never
     reaches its pre-sort. The page is labelled demo and says nothing was sent. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Field, Toaster, toast } from '$lib/look/kit/index.js';
  import { hasHeavyWordsInText } from '$lib/onboarding-part2.js';
  import { CREWS_COMMUNITY, validateShoutout } from '$lib/crews-community.js';

  const copy = CREWS_COMMUNITY.n102;
  const recipientHandle = $derived(
    (page.url.searchParams.get('to') ?? 'GrootmanSipho_demo').trim().slice(0, 24) || 'GrootmanSipho_demo'
  );
  const recipientRole = $derived(page.url.searchParams.get('role') ?? 'grootman');
  const capReached = $derived(page.url.searchParams.get('cap') === '1');
  const isPro = $derived(recipientRole === 'pro' || recipientRole === 'expert');

  let value = $state('');
  let reason = $state('');
  let errorText = $state('');
  let sent = $state(false);
  let sentNotice = $state('');

  const heavyWords = $derived(hasHeavyWordsInText(value));
  const fieldProps = $derived({
    name: 'shoutoutLine',
    label: copy.lineLabel,
    hint: copy.lineHint,
    multiline: true,
    maxlength: 200,
    required: true,
    error: errorText || undefined
  });

  function toggleReason(r: string) {
    reason = reason === r ? '' : r;
  }

  function handleSend(event: SubmitEvent) {
    event.preventDefault();
    errorText = '';
    const check = validateShoutout({
      recipientHandle,
      recipientRole,
      line: value,
      reason,
      dailyCapReached: capReached
    });
    if (!check.ok) {
      errorText =
        check.reason === 'too_long'
          ? 'Keep your shoutout under 200 characters.'
          : 'Write one short line for your brother before sending.';
      return;
    }
    sentNotice = `Demo only: nothing was sent to @${recipientHandle}. When this is connected, he gets it privately first and decides where to show it.`;
    sent = true;
    toast('Demo only: nothing was sent.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="shout-new" data-screen-code="N102" data-pro-blocked={isPro ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if isPro}
      <section class="panel" role="status">
        <p class="body">{copy.proBlockedNotice}</p>
      </section>
    {:else if capReached}
      <section class="panel" role="status">
        <p class="body">{copy.capReachedNotice}</p>
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else if sent}
      <section class="panel highlight" role="status" aria-live="polite" data-shoutout-sent="true">
        <p class="body"><strong>{sentNotice}</strong></p>
        <div class="acts">
          <a class="lk-btn wide" href="/shoutouts">Preview Shoutouts received (N103)</a>
          <a class="lk-btn ghost wide" href="/?screen=home">Back to Majita</a>
        </div>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handleSend} novalidate>
        <p class="to-line">To: <strong>@{recipientHandle}</strong></p>

        <Field bind:value {...fieldProps}/>

        {#if heavyWords}
          <aside class="heavy-offer" data-plain="" aria-label="Help is available">
            <p>Those words sound heavy. Real human help is one tap away right now.</p>
            <a class="help-now" href="/help" data-sveltekit-reload>Open the offline help card</a>
          </aside>
        {/if}

        <fieldset class="grp">
          <legend>Reason (optional — none pre-picked)</legend>
          <div class="chips">
            {#each copy.reasons as r (r)}
              <button
                type="button"
                class="chip"
                data-reason-chip={r}
                aria-pressed={reason === r}
                onclick={() => toggleReason(r)}
              >
                {r}
              </button>
            {/each}
          </div>
        </fieldset>

        <button type="submit" class="lk-btn wide" disabled={!mounted}>{copy.submitLabel}</button>
      </form>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .shout-new { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 14px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .to-line { margin: 0; font-size: calc(15px * var(--lk-a)); }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .heavy-offer { font-family: system-ui, -apple-system, sans-serif; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: 3px; background: var(--t-wash); display: flex; flex-direction: column; gap: 6px; }
  .heavy-offer p { margin: 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .help-now { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
