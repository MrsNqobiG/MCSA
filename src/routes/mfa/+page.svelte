<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form } = $props();
</script>

<svelte:head><title>Your code</title></svelte:head>

<HelpLink />

<main class="native">
  <h1>Enter your code</h1>
  <p class="sub">Signing in as {data.handle}. Open your authenticator app and type the 6-digit code it shows. It changes every 30 seconds.</p>
  {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
  <form method="POST">
    <label>Code <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" minlength="6" maxlength="8" autocapitalize="off" spellcheck="false" required /></label>
    <button>Continue</button>
  </form>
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
  .back { min-height: 48px; display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 14px; }
</style>
