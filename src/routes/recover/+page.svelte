<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  // The mock-up has no recovery screen (nor a sign-in one) — this follows the same idiom as
  // the host's handle step. Copy is new → ⟦COPY-UNREVIEWED⟧.
  let { form } = $props();
</script>

<svelte:head><title>Get back in</title></svelte:head>

<HelpLink />

<main class="native">
  {#if form?.codes}
    <h1>Keep these safe.</h1>
    <p class="sub">Your old codes no longer work. Any one of these gets you back in — once each. Screenshot them or write them down. They won't be shown again.</p>
    <ol class="codes">
      {#each form.codes as c (c)}<li>{c}</li>{/each}
    </ol>
    <a class="primary" href="/?screen=home" data-sveltekit-reload>I've saved them — take me in</a>
  {:else if form?.recovered}
    <h1>You're back in.</h1>
    <p class="sub">Your passphrase is changed and every other device has been signed out. That code is used up.</p>
    <p class="left" data-remaining={form.remaining}>
      {form.remaining === 0 ? 'You have no recovery codes left.' : form.remaining === 1 ? 'You have 1 recovery code left.' : `You have ${form.remaining} recovery codes left.`}
    </p>
    {#if form.remaining <= 1}
      <p class="sub">Get a fresh set now, so you're never locked out.</p>
      <form method="POST" action="?/regenerate"><button class="primary">Give me five new codes</button></form>
      <a class="quiet" href="/?screen=home" data-sveltekit-reload>Not now</a>
    {:else}
      <a class="primary" href="/?screen=home" data-sveltekit-reload>Take me to majita</a>
      <form method="POST" action="?/regenerate"><button class="ghost">Give me five new codes instead</button></form>
    {/if}
  {:else}
    <h1>Get back in</h1>
    <p class="sub">Use one of the recovery codes you saved when you joined. Each one works once. We can't reset your passphrase any other way — we don't know who you are.</p>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    <form method="POST" action="?/recover" class="fields">
      <label>Handle <input name="handle" value={form?.handle ?? ''} autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="24" required /></label>
      <label>Recovery code <input name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" maxlength="40" required /></label>
      <label>New passphrase <input name="passphrase" type="password" autocomplete="new-password" minlength="8" required /></label>
      <button class="primary">Change my passphrase</button>
    </form>
    <a class="quiet" href="/signin">I remember it — sign in</a>
  {/if}
</main>

<style>
  .native { max-width: 480px; margin-inline: auto; padding: 16px 22px 40px; display: flex; flex-direction: column; gap: 14px; }
  h1 { font-size: 30px; font-weight: 700; line-height: 1.1; letter-spacing: -0.02em; margin: 18px 0 0; }
  .sub { color: var(--muted); margin: 0; font-size: 15px; text-wrap: pretty; }
  .left { margin: 0; font-weight: 700; }
  .err { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--paper); border: 1.5px solid var(--ink); font-size: 14px; }
  .fields { display: flex; flex-direction: column; gap: 14px; }
  label { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; color: var(--muted); }
  input { height: 52px; border: 1.5px solid var(--wash); border-radius: 14px; padding: 0 14px; font-size: 17px; font-family: inherit; color: var(--ink); background: var(--white); }
  .primary, .ghost { height: 54px; width: 100%; border-radius: 14px; font-size: 17px; font-weight: 600; font-family: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; text-decoration: none; }
  .primary { border: 0; background: var(--ink); color: var(--white); }
  .ghost { height: 48px; border: 1.5px solid var(--ink); background: transparent; color: var(--ink); font-size: 15px; font-weight: 500; }
  .quiet { min-height: 48px; display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 14px; }
  .codes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .codes li { font-family: ui-monospace, Menlo, monospace; font-size: 18px; letter-spacing: 0.06em; text-align: center; padding: 12px; border-radius: 12px; background: var(--paper); user-select: all; }
</style>
