<!-- N4 PIN unlock: the keypad on the cover. Checks the PIN against the record on this phone, so it works with no signal. A wrong PIN never
     deletes anything: after five tries he waits. The way to help is above it (static/theme-boot.js), outside this component. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { readStoredPin, removeStoredPin, triesLeftIn, verifyPinOnDevice, wrongTry, noTries } from '$lib/pin-lock.js';

  let { onopen }: { onopen: () => void } = $props();
  const copy = ONBOARDING_P2.n4, DIGITS = [...'1234567890'];
  let entered = $state(''), checking = $state(false), errorText = $state(''), wait = $state(0), clearing = $state(false);
  const inWords = $derived(wait > 90 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`);
  onMount(() => {
    const look = () => { wait = triesLeftIn(); };
    look();
    const t = setInterval(look, 1000);
    return () => clearInterval(t);
  });

  async function tryUnlock(event: SubmitEvent) {
    event.preventDefault();
    if (checking || wait || entered.length < 4) return;
    errorText = ''; checking = true;
    const ok = await verifyPinOnDevice(entered, readStoredPin());
    checking = false; entered = '';
    if (ok) { noTries(); onopen(); return; }
    wait = wrongTry();
    errorText = copy.wrongPinError;
  }
  async function clearPhone() {
    if (checking) return;
    checking = true; errorText = '';
    try {
      const { keptByPath } = await import('$lib/offline-queue.js');
      const kept = await keptByPath();
      if (kept['/api/crisis/tickets']) { errorText = copy.clearWaits; checking = false; return; } // a man who asked for a person: nothing deletes that
      const { leavingMan } = await import('$lib/private-wipe.js'), { owe } = await import('$lib/log-out-owed.js');
      await leavingMan(''); owe('ow'); // the same two steps as Log out; the first page then clears the phone (+layout.svelte)
      removeStoredPin(); // or that page would ask for it while it clears
      location.replace('/');
    } catch { errorText = "This phone didn't answer, so nothing was cleared. Try again."; checking = false; }
  }
</script>

<LookPage>
  <main class="unlock" data-screen-code="N4" data-host="pin-pad">
    <h1 tabindex="-1">{copy.unlockTitle}</h1>
    <p>{copy.unlockLead}</p>
    <form onsubmit={tryUnlock} novalidate>
      <label for="n4-pin-input">PIN (4 to 6 digits)</label>
      <input id="n4-pin-input" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength={6} bind:value={entered} aria-invalid={errorText ? 'true' : undefined} aria-describedby="n4-err" />
      <div class="keypad" role="group" aria-label="PIN keypad">
        {#each DIGITS as d (d)}<button type="button" class="key" onclick={() => { if (entered.length < 6) entered += d; }}>{d}</button>{/each}
        <button type="button" class="key wide-key" onclick={() => { entered = entered.slice(0, -1); }}>Delete</button>
      </div>
      <p class="err" id="n4-err" role="alert">{errorText}</p>
      {#if wait}<p>{copy.waitNote.replace('{wait}', inWords)}</p>{/if}
      <button type="submit" class="lk-btn wide" disabled={checking || wait > 0 || entered.length < 4}>{checking ? 'Checking…' : copy.unlockButtonLabel}</button>
    </form>
    <details>
      <summary>{copy.forgotLabel}</summary>
      <div class="more">
      <p>{copy.forgotNote}</p>
      <a class="lk-btn ghost wide" href="/signin" data-sveltekit-reload>Sign in with your passphrase</a>
      <a class="lk-btn ghost wide" href="/recover" data-sveltekit-reload>Use a spare key</a>
      {#if clearing}
        <p><strong>{copy.clearNote}</strong></p>
        <button type="button" class="lk-btn wide" onclick={clearPhone} disabled={checking}>{copy.clearConfirm}</button>
        <button type="button" class="lk-btn ghost wide" onclick={() => { clearing = false; }}>Keep everything</button>
      {:else}<button type="button" class="plain" onclick={() => { clearing = true; }}>{copy.clearLabel}</button>{/if}
      </div>
    </details>
  </main>
</LookPage>

<style>
  .unlock, form, .more { display: flex; flex-direction: column; gap: 12px; }
  h1:focus { outline: none; }
  p { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; }
  label { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  input { min-height: 52px; min-width: 0; padding: 0 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); box-shadow: inset 0 0 0 1.5px var(--lk-hair); color: var(--t-text); font-size: calc(20px * var(--lk-a)); letter-spacing: 0.25em; text-align: center; }
  .keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .key { min-height: 52px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 700 calc(18px * var(--lk-a)) / 1 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .wide-key { grid-column: span 2; font-size: calc(15px * var(--lk-a)); }
  .err { font-weight: 700; }
  .err:empty { display: none; }
  summary, .plain { min-height: 48px; display: flex; align-items: center; font-weight: 700; font-size: calc(15px * var(--lk-a)); cursor: pointer; }
  .plain { padding: 0; border: 0; background: none; color: var(--t-text); text-align: left; text-decoration: underline; }
</style>
