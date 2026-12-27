<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import { signInWithPasskey } from '$lib/passkey-client';
  let { data, form } = $props();
  let status = $state('');
  let busy = $state(false);
  async function usePasskey() {
    busy = true; status = '';
    const r = await signInWithPasskey();
    if (r.ok) { window.location.href = r.next; return; }
    status = r.message; busy = false;
  }
</script>

<svelte:head><title>Your code</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>{data.passkey ? 'Confirm it is you' : 'Enter your code'}</h1>
  <p class="sub">Signing in as {data.handle}.</p>
  {#if data.passkey}
    <!-- L74: passkey first (fingerprint, face or screen lock); the code below stays as the fallback -->
    <button type="button" class="primary" data-passkey-signin onclick={usePasskey} disabled={busy}>{busy ? 'Waiting for your passkey…' : 'Use my passkey'}</button>
    <p class="status" role="status" aria-live="polite">{status}</p>
    <noscript><p class="sub">Passkeys need JavaScript. Use the 6-digit code if you set one up.</p></noscript>
  {/if}
  {#if data.code || !data.passkey}
    {#if data.passkey}<h2>Or use your 6-digit code</h2>{/if}
    <p class="sub">Open your authenticator app and type the 6-digit code it shows. It changes every 30 seconds.</p>
    {#if form?.message}<!-- svelte-ignore a11y_autofocus --><p class="err" role="alert" tabindex="-1" autofocus>{form.message}</p>{/if}
    {#if form && 'recover' in form}<a class="back" href="/recover">Use a recovery code</a>{/if}
    <form method="POST">
      <label>Code <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" minlength="6" maxlength="8" autocapitalize="off" spellcheck="false" required /></label>
      <button>Continue</button>
    </form>
  {/if}
  <a class="back" href="/signin">Start again</a>
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; padding-top: 6vh; }
  h1 { font-size: 24px; margin: 0; }
  .sub { color: var(--muted); margin: 0; font-size: 14px; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; margin: 0; }
  form { display: flex; flex-direction: column; gap: 12px; }
  label { display: flex; flex-direction: column; gap: 6px; font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 20px; letter-spacing: 0.2em; background: var(--white); color: var(--ink); }
  button { min-height: 52px; border-radius: 14px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 16px; }
  h2 { font-size: 16px; margin: 8px 0 0; }
  .status { margin: 0; min-height: 1.2em; font-size: 14px; color: var(--ink); }
  .back { min-height: 48px; display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 14px; }
</style>
