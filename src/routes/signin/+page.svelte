<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  let { form } = $props();
</script>

<svelte:head><title>Sign in</title></svelte:head>

<HelpLink />

<main class="signin native">
  <h1>Sign in</h1>
  <p class="sub">Your handle is a pseudonym. No real name, no phone, no email required.</p>
  {#if form?.message}<p class="err">{form.message}</p>{/if}
  <form method="POST">
    <label>Handle <input name="handle" autocomplete="username" required /></label>
    <label>Passphrase <input name="passphrase" type="password" autocomplete="current-password" required /></label>
    <button>Sign in</button>
  </form>
  <a class="forgot" href="/recover">Forgot your passphrase? Use a recovery code</a>
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px; }
  .forgot { min-height: 48px; display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 14px; }
  .signin { display: flex; flex-direction: column; gap: 12px; padding-top: 6vh; }
  h1 { font-size: 24px; margin: 0; }
  .sub { color: var(--muted); margin: 0; font-size: 14px; }
  .err { color: var(--ink); background: var(--wash); border-radius: 10px; padding: 10px 12px; }
  form { display: flex; flex-direction: column; gap: 12px; }
  label { display: flex; flex-direction: column; gap: 6px; font-size: 14px; color: var(--muted); }
  input { min-height: 48px; border: 1px solid var(--wash); border-radius: 12px; padding: 0 12px; font-size: 16px; background: var(--white); color: var(--ink); }
  button { min-height: 52px; border-radius: 14px; border: none; background: var(--ink); color: var(--white); font-weight: 700; font-size: 16px; }
</style>
