<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form } = $props();
</script>

<svelte:head><title>Set up your second factor</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Set up your second factor</h1>
  {#if data.enrolled}
    <p class="sub">Your account already has an authenticator app. <a href="/signin/next">Continue</a>.</p>
  {:else}
    <p class="sub">Your role can see things a man trusted us with, so signing in needs your passphrase and a code from an authenticator app on your phone. This is required for the role; it protects him and it protects you.</p>
    <ol class="steps">
      <li>Open an authenticator app (any app that supports time-based codes).</li>
      <li>Add an account by entering this key by hand: <span class="key" data-mfa-secret>{data.secret}</span></li>
      <li>Type the 6-digit code the app now shows for MCSA.</li>
    </ol>
    <details><summary>Set-up link, if your app accepts one</summary><p class="uri">{data.uri}</p></details>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    <form method="POST">
      <label>Code from the app <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" minlength="6" maxlength="8" autocapitalize="off" spellcheck="false" required /></label>
      <button>Turn it on</button>
    </form>
    <p class="sub">Keep your recovery codes safe — they are the way back in if you lose the phone.</p>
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
</style>
