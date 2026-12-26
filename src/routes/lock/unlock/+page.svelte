<!-- G119 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N4 PIN unlock (Gemini batch 04 part 2, reviewed 19 Dec 2026). Checks the PIN against the PBKDF2 record on this phone
     (works offline). NOT SWITCHED ON: the app does not send him here when it opens yet, and the page says so. The help
     link sits above the keypad and needs no PIN. Gemini's "Quick exit" to a made-up weather screen was removed (quick
     exit belongs to the crisis team's component), and "Forgot PIN?" no longer points at account recovery, which does not
     reset a phone PIN. Unlock is disabled until the page's code runs, so an early tap can't put the PIN in the address
     bar (early-tap guard). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { readStoredPin, verifyPinOnDevice } from '$lib/pin-lock.js';

  const copy = ONBOARDING_P2.n4;
  const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

  let storedRecord = $state<ReturnType<typeof readStoredPin>>(null);
  let entered = $state('');
  let checking = $state(false);
  let errorText = $state('');
  let mounted = $state(false);

  onMount(() => {
    storedRecord = readStoredPin();
    mounted = true;
  });

  function appendDigit(d: string) {
    if (entered.length >= 6) return;
    errorText = '';
    entered += d;
  }

  function backspace() {
    errorText = '';
    entered = entered.slice(0, -1);
  }

  async function tryUnlock(event: SubmitEvent) {
    event.preventDefault();
    if (checking || !storedRecord) return;
    errorText = '';
    checking = true;
    const ok = await verifyPinOnDevice(entered, storedRecord);
    checking = false;
    entered = '';
    if (ok) {
      await goto('/?screen=home');
      return;
    }
    errorText = copy.wrongPinError;
  }
</script>

<svelte:head><title>{copy.unlockTitle} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="unlock lk-open" data-screen-code="N4">
    <a class="help-top" href="/help" data-sveltekit-reload>Open the help numbers (no PIN needed)</a>

    <h1>{copy.unlockTitle}</h1>
    <p class="not-on" role="note">{copy.notOnYet}</p>
    <p class="lede">{copy.unlockLead}</p>

    {#if mounted && !storedRecord}
      <section class="panel" role="status">
        <p>{copy.noPinSetNote}</p>
        <a class="lk-btn wide" href="/lock/pin">Set a PIN</a>
      </section>
    {:else}
      <form class="panel" onsubmit={tryUnlock} novalidate>
        <label class="lab" for="n4-pin-input">PIN (4 to 6 digits)</label>
        <input
          id="n4-pin-input"
          name="pin"
          type="password"
          inputmode="numeric"
          autocomplete="off"
          maxlength={6}
          bind:value={entered}
          aria-invalid={errorText ? 'true' : undefined}
          aria-describedby={errorText ? 'n4-err' : undefined}
        />

        <div class="keypad" role="group" aria-label="PIN keypad">
          {#each DIGITS as d (d)}
            <button type="button" class="key" data-digit={d} disabled={!mounted} onclick={() => appendDigit(d)}>{d}</button>
          {/each}
          <button type="button" class="key wide-key" disabled={!mounted} data-action="n4.backspace" onclick={backspace}>Delete</button>
        </div>

        {#if errorText}
          <p class="err" id="n4-err" role="alert">{errorText}</p>
        {/if}

        <button type="submit" class="lk-btn wide" data-action="n4.unlock" disabled={!mounted || checking || entered.length < 4}>
          <Icon name="lock-open" size={18} />
          <span>{checking ? 'Checking…' : copy.unlockButtonLabel}</span>
        </button>
      </form>
    {/if}

    <p class="note">{copy.forgotNote} <a href="/lock/pin">Set a PIN</a></p>
  </main>
</LookPage>

<style>
  .unlock { display: flex; flex-direction: column; gap: var(--rel-md); }
  :global(.lk-page) a.help-top { min-height: 52px; padding: 10px 16px; border-radius: var(--lk-radius-btn); background: var(--t-text); color: var(--t-surface); font-family: system-ui, -apple-system, sans-serif; font-weight: 700; font-size: calc(15.5px * var(--lk-a)); text-decoration: none; display: flex; align-items: center; justify-content: center; text-align: center; }
  .not-on { margin: 0; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: var(--lk-radius-card); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .lab { font-weight: 700; font-size: calc(14px * var(--lk-a)); color: var(--t-text); }
  input { min-height: 52px; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--lk-hair); color: var(--t-text); font-size: calc(20px * var(--lk-a)); letter-spacing: 0.25em; text-align: center; }
  .keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .key { min-height: 52px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 700 calc(18px * var(--lk-a)) / 1 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .wide-key { grid-column: span 2; font-size: calc(15px * var(--lk-a)); }
  .err { margin: 0; padding: 10px 12px; background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .panel button.lk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .note { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .note a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
