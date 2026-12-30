<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import { enrolPasskey } from '$lib/passkey-client';
  import { onMount } from 'svelte';
  let { data, form } = $props();
  onMount(() => { if (form) document.getElementById('enrol-said')?.focus(); }); // the page loads anew after a form: said only if it has the focus
  let status = $state('');
  let busy = $state(false);
  async function addPasskey() {
    busy = true; status = '';
    const r = await enrolPasskey();
    if (r.ok) { window.location.href = r.next; return; }
    status = r.message; busy = false;
  }
</script>

<svelte:head><title>Set up your second factor</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Set up your second factor</h1>
  {#if data.enrolled}
    <p class="sub">Your account already has a second factor. <a href="/signin/next">Continue</a>.</p>
    <button type="button" class="secondary" data-passkey-enrol onclick={addPasskey} disabled={busy}>{busy ? 'Waiting for your passkey…' : 'Add a passkey'}</button>
    <p class="status" role="status" aria-live="polite">{status}</p>
  {:else}
    <p class="sub">Your role can see things a man trusted us with, so signing in needs your passphrase and a second step. This is required for the role; it protects him and it protects you.</p>
    <h2>Use a passkey</h2>
    <p class="sub">Your phone or computer confirms it is you with your fingerprint, face or screen lock. Nothing to type, nothing to read aloud.</p>
    <button type="button" class="primary" data-passkey-enrol onclick={addPasskey} disabled={busy}>{busy ? 'Waiting for your passkey…' : 'Set up a passkey'}</button>
    <p class="status" role="status" aria-live="polite">{status}</p>
    {#if data.noKey}
    <p class="err" id="enrol-said" role="alert" tabindex="-1">{form ? 'Not set up. ' : ''}An authenticator app can't be set up now: the fault is on our side. Set up a passkey instead, or tell an admin. Then stay signed in: until this is fixed, you can only sign in again with a recovery code. If a man is waiting, call another on-call professional.</p><!-- ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
    {:else}
    <h2>Or use an authenticator app</h2>
    <ol class="steps">
      <li>Open an authenticator app (any app that supports time-based codes).</li>
      <li>Add an account by entering this key by hand: <span class="key" data-mfa-secret>{data.secret}</span></li>
      <li>Type the 6-digit code the app now shows for MCSA.</li>
    </ol>
    <details><summary>Set-up link, if your app accepts one</summary><p class="uri">{data.uri}</p></details>
    {#if form?.message}<p class="err" id="enrol-said" role="alert" tabindex="-1">{form.message}</p>{/if}
    <form method="POST">
      <label>Code from the app <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" minlength="6" maxlength="8" autocapitalize="off" spellcheck="false" required /></label>
      <button>Turn it on</button>
    </form>
    <p class="sub">Keep your recovery codes safe — they are the way back in if you lose the phone.</p>
    {/if}
  {/if}
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; padding-top: 6vh; }
  h1 { font-size: 24px; margin: 0; }
  .sub { color: var(--muted); margin: 0; font-size: 14px; }
  .steps { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 15px; }
  .key { display: inline-block; font-family: ui-monospace, monospace; font-size: 18px; letter-spacing: 0.08em; background: var(--wash); border-radius: 8px; padding: 6px 10px; margin-top: 6px; overflow-wrap: anywhere; user-select: all; }
  .uri { font-family: ui-monospace, monospace; font-size: 12px; overflow-wrap: anywhere; margin: 8px 0 0; color: var(--muted); }
  summary { min-height: 48px; display: flex; align-items: center; cursor: pointer; color: var(--muted); font-size: 14px; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; margin: 0; }
  form { display: flex; flex-direction: column; gap: 12px; }
  label { display: flex; flex-direction: column; gap: 6px; font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 20px; letter-spacing: 0.2em; background: var(--white); color: var(--ink); }
  button { min-height: 52px; border-radius: 14px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 16px; }
  a { color: var(--ink); }
  h2 { font-size: 16px; margin: 8px 0 0; }
  .status { margin: 0; min-height: 1.2em; font-size: 14px; color: var(--ink); }
  .secondary { min-height: 52px; border-radius: 14px; border: 1px solid var(--ink); background: var(--white); color: var(--ink); font-weight: 700; font-size: 16px; }
</style>
