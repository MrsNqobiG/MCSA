<!-- ON-31 Invite code (L1114). The operator, 24 Dec 2026: a link fills in the code, he can also type it, each code works once.
     The link carries the code after a #, so it never reaches a server's log. Nobody needs a code in this test version, and help
     never asks for one. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { SubmitButton } from '$lib/look/kit/index.js';
  import type { SubmitFunction } from './$types';

  let { form } = $props();
  let input = $state<HTMLInputElement>(), filled = $state(false), busy = $state(false), lost = $state(false);
  const WHY: Record<string, string> = {
    shape: "That doesn't look like one of our codes. A code has ten letters and numbers, like ABCDE-23456.",
    unknown: "We don't know that code. Check it against your invite and try again.",
    used: 'That code has been used already. Each one works once.',
    busy: "We couldn't check your code just now. Try again in a minute."
  };
  const wrong = $derived(lost ? 'No answer from MCSA, so your code was not checked. It is still here. Try again when you have signal.' : form?.why ? WHY[form.why] : '');
  onMount(() => {
    let code = '';
    try { code = decodeURIComponent(location.hash.slice(1)).slice(0, 40); } catch { /* a broken link: he can type it */ }
    if (code && input && !input.value) { input.value = code; filled = true; }
  });
  const send: SubmitFunction = ({ cancel }) => {
    if (busy) { cancel(); return; }
    busy = true; lost = false;
    return async ({ result, update }) => {
      if (result.type === 'error') lost = true; else await update({ reset: false });
      busy = false;
      if (result.type !== 'redirect') { await tick(); input?.focus(); }
    };
  };
</script>

<svelte:head><title>Joining by invite · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="invite lk-open" data-screen-code="ON-31">
    <h1>Your invite</h1>
    <p class="lede">When MCSA launches, the first men will join by invite. This is a test version, so you don't need one.</p>
    <form method="POST" use:enhance={send}>
      <label for="on31">Your code</label>
      <input id="on31" name="code" bind:this={input} defaultValue={form?.typed ?? ''} maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required aria-invalid={wrong ? 'true' : undefined} aria-describedby="on31-said" />
      <p id="on31-said" class:wrong={!!wrong} role="status">{wrong || (filled ? 'Filled in from your link.' : 'Each code works once. Capital or small letters are both fine.')}</p>
      <SubmitButton label="Continue" waiting="Checking…" state={busy ? 'waiting' : 'idle'} />
    </form>
    <h2>No code?</h2>
    <p>Join without one for now. Help is open to anyone, and it stays that way after launch.</p>
    <a class="lk-btn ghost wide" href="/welcome/age">I don't have a code</a>
    <p><a class="back" href="/welcome/about">What is MCSA?</a></p>
  </main>
</LookPage>

<style>
  .invite, form { display: flex; flex-direction: column; gap: 14px; }
  form { gap: 8px; }
  p { margin: 0; overflow-wrap: anywhere; }
  label { font-weight: 700; }
  input { width: 100%; box-sizing: border-box; min-height: 56px; padding: 0 14px; border: 1px solid var(--t-text); border-radius: 3px; background: var(--t-surface); color: var(--t-text); font: 700 20px/1.2 var(--lk-body, inherit); letter-spacing: .08em; text-transform: uppercase; }
  #on31-said { min-height: 3em; }
  .wrong { font-weight: 700; }
  h2 { margin: 10px 0 0; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
