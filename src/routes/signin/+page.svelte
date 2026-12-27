<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { form } = $props();
  // the page loads anew after the form, and a screen reader does not say an alert that was there from the start
  onMount(() => document.getElementById('signin-said')?.focus());
</script>

<svelte:head><title>Sign in</title><meta name="description" content="Sign in to Men's Conference SA with your handle. No real name, phone number or email needed." /></svelte:head>

<HelpLink />

<LookPage>
<main class="signin native">
  <h1>Sign in</h1>
  <p class="sub">Your handle is a pseudonym. No real name, no phone, no email required.</p>
  {#if form?.message}<p class="err" id="signin-said" role="alert" tabindex="-1">{form.message}</p>
  {:else if page.url.searchParams.has('again')}<p class="err" id="signin-said" role="alert" tabindex="-1">That took too long, or MCSA restarted. Type your passphrase again.</p>{/if}<!-- ⟦COPY-UNREVIEWED⟧ -->
  <form method="POST">
    <label>Handle <input name="handle" autocomplete="username" required /></label>
    <label>Passphrase <input name="passphrase" type="password" autocomplete="current-password" required /></label>
    <button>Sign in</button>
  </form>
  <a class="quiet" href="/recover">Forgot your passphrase? Use a recovery code</a>
</main>
</LookPage>

<style>
  .signin { padding-top: 6vh; }
  form { display: flex; flex-direction: column; gap: 14px; }
</style>