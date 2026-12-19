<!-- N4 PIN set (Gemini batch 04 part 2, reviewed 19 Dec 2026). 4-6 digits, hashed with the browser's Web Crypto
     PBKDF2-SHA256 on this phone only; never sent. NOT SWITCHED ON: nothing in the app asks for the PIN when it opens yet,
     and the page says so first. Save is disabled until the page's code runs (a tap before that would be the browser's own
     form send, which would put the PIN in the address bar: early-tap guard). The help numbers never need this PIN. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { readStoredPin, removeStoredPin, savePinOnDevice, validatePinPair } from '$lib/pin-lock.js';

  const copy = ONBOARDING_P2.n4;
  const icon18 = { size: 18 };

  let pin = $state('');
  let confirmPin = $state('');
  let errorText = $state('');
  let saving = $state(false);
  let saved = $state(false);
  let hasExisting = $state(false);
  let status = $state('');
  let mounted = $state(false);

  onMount(() => {
    mounted = true;
    hasExisting = Boolean(readStoredPin());
  });

  async function handleSetPin(event: SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    errorText = '';

    const check = validatePinPair(pin, confirmPin);
    if (!check.ok) {
      errorText =
        check.reason === 'mismatch'
          ? 'The two PINs do not match. Enter the same 4 to 6 digits in both boxes.'
          : 'Enter 4 to 6 digits (numbers 0-9 only).';
      return;
    }

    saving = true;
    try {
      await savePinOnDevice(check.pin);
      pin = '';
      confirmPin = '';
      saved = true;
      hasExisting = true;
    } catch {
      errorText = "Couldn't keep the PIN on this phone (private browsing can block it). Nothing was saved.";
    } finally {
      saving = false;
    }
  }

  function removePin() {
    if (removeStoredPin()) {
      hasExisting = false;
      saved = false;
      status = 'PIN removed from this phone.';
    } else {
      status = "Couldn't remove the PIN on this phone. Close the app's other tabs and try again.";
    }
  }
</script>

<svelte:head><title>{copy.setTitle} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="pin-set" data-screen-code="N4">
    <h1>{copy.setTitle}</h1>
    <p class="not-on" role="note">{copy.notOnYet}</p>
    <p class="lede">{copy.setLead}</p>

    {#if saved}
      <section class="panel highlight" role="status" aria-live="polite">
        <p><strong>{copy.savedNotice}</strong></p>
        <div class="acts">
          <a class="lk-btn wide" href="/lock/unlock">Try the unlock screen</a>
          <a class="lk-btn ghost wide" href="/?screen=home">Go to MCSA</a>
        </div>
      </section>
    {:else}
      <form class="lk-form panel" onsubmit={handleSetPin} novalidate>
        <label class="lab" for="n4-pin">{copy.pinLabel}</label>
        <input id="n4-pin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength={6} required bind:value={pin}/>

        <label class="lab" for="n4-confirm">{copy.confirmLabel}</label>
        <input id="n4-confirm" name="confirmPin" type="password" inputmode="numeric" autocomplete="off" maxlength={6} required bind:value={confirmPin}/>

        {#if errorText}
          <p class="err" role="alert">{errorText}</p>
        {/if}

        <button type="submit" class="lk-btn wide" disabled={saving || !mounted}>{saving ? copy.savingLabel : copy.savePinLabel}</button>

        {#if hasExisting}
          <button type="button" class="lk-btn ghost wide" onclick={removePin}>Turn off PIN</button>
        {/if}
      </form>
    {/if}

    <p class="status" role="status" aria-live="polite">{status}</p>

    <p class="notice" role="note">
      <span class="ni" aria-hidden="true"><Icon name="lock" {...icon18}/></span>
      <span>{copy.duressNote}</span>
    </p>
  </main>
</LookPage>

<style>
  .pin-set { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .lab { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  input { min-height: 50px; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(18px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); letter-spacing: 0.2em; }
  .err { margin: 0; padding: 10px 12px; border-left: 3px solid var(--w-ember); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); font-weight: 600; }
  .not-on { margin: 0; padding: 12px 14px; border: 2px solid var(--t-text); border-radius: var(--lk-radius-card); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .status { margin: 0; font-size: calc(14px * var(--lk-a)); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
</style>
