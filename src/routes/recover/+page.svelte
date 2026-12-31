<script lang="ts">
  import { onMount } from 'svelte';
  import { owe, owes } from '$lib/log-out-owed.js';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  // The mock-up has no recovery screen (nor a sign-in one) — this follows the same idiom as
  // the host's handle step. Copy is new → ⟦COPY-UNREVIEWED⟧.
  let { form } = $props();
  onMount(() => document.getElementById('recover-said')?.focus()); // there from the start: a screen reader would not say it
  $effect(() => { if (form?.recovered || form?.codes) owe(owes('w') ? 'w' : ''); }); // F42: he is signed in anew here, so an older log-out has nothing left to end
</script>

<svelte:head><title>Get back in</title><meta name="description" content="Lost your passphrase? Use one of your recovery codes to get back into your Men's Conference SA account." /></svelte:head>

<HelpLink />

{#snippet newCodes(look: string, words: string)}
  <form method="POST" action="?/regenerate" class="fields">
    <label>Your passphrase <input name="passphrase" type="password" autocomplete="current-password" required /></label>
    <button class={look}>{words}</button>
  </form>
{/snippet}

<LookPage>
<main class="native">
  {#if form?.codes}
    <h1>Keep these safe.</h1>
    <p class="sub">Your old codes no longer work. Any one of these gets you back in — once each. Screenshot them or write them down. They won't be shown again.</p>
    <ol class="codes">
      {#each form.codes as c (c)}<li>{c}</li>{/each}
    </ol>
    <a class="primary" href="/?screen=home" data-sveltekit-reload>I've saved them — take me in</a>
  {:else if form && 'renew' in form}
    <h1>New recovery codes</h1>
    <p id="recover-said" class="err" role="alert" tabindex="-1">{form.message}</p>
    {@render newCodes('primary', 'Give me five new codes')}
    <a class="quiet" href="/?screen=home" data-sveltekit-reload>Not now</a>
  {:else if form?.recovered}
    <h1>You're back in.</h1>
    <p class="sub">Your passphrase is changed and every other device has been signed out. That code is used up.</p>
    <p class="left" data-remaining={form.remaining}>
      {form.remaining === 0 ? 'You have no recovery codes left.' : form.remaining === 1 ? 'You have 1 recovery code left.' : `You have ${form.remaining} recovery codes left.`}
    </p>
    {#if form.remaining <= 1}
      <p class="sub">Get a fresh set now, so you're never locked out.</p>
      {@render newCodes('primary', 'Give me five new codes')}
      <a class="quiet" href="/?screen=home" data-sveltekit-reload>Not now</a>
    {:else}
      <a class="primary" href="/?screen=home" data-sveltekit-reload>Take me to majita</a>
      {@render newCodes('ghost', 'Give me five new codes instead')}
    {/if}
  {:else}
    <h1>Get back in</h1>
    <p class="sub">Use one of the recovery codes you saved when you joined. Each one works once. We can't reset your passphrase any other way — we don't know who you are.</p>
    {#if form?.message}<p id="recover-said" class="err" role="alert" tabindex="-1">{form.message}</p>{/if}
    <form method="POST" action="?/recover" class="fields">
      <label>Handle <input name="handle" defaultValue={form?.handle ?? ''} autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="24" required /></label>
      <label>Recovery code <input name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" maxlength="40" required /></label>
      <label>New passphrase <input name="passphrase" type="password" autocomplete="new-password" minlength="8" required /></label>
      <button class="primary">Change my passphrase</button>
    </form>
    <a class="quiet" href="/signin">I remember it — sign in</a>
  {/if}
</main>
</LookPage>

<style>
  .left { margin: 0; font-weight: 700; }
  .fields { display: flex; flex-direction: column; gap: 14px; }
</style>
