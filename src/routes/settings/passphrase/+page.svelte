<!-- N40 (L1134) Change my passphrase, or get five new codes. Each asks for the passphrase he has now (confirm.ts). Codes are shown once,
     and kept nowhere on the phone. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';

  let { data, form } = $props();
  let busy = $state(''), lost = $state(''), ready = $state(false), show = $state(false);
  onMount(() => { ready = true; });
  const send: SubmitFunction = ({ cancel, action }) => {
    if (busy) return cancel();
    const which = busy = action.search.slice(2); lost = '';
    return async ({ result, update }) => {
      if (result.type === 'error') lost = which; else await update();
      busy = ''; await tick(); document.getElementById('pp-said')?.focus();
    };
  };
  const LOST: Record<string, string> = {
    change: "MCSA didn't answer, so we can't say if your passphrase changed. When you sign in, try the new one first, then the old one.",
    codes: "MCSA didn't answer. Your old codes may have stopped working. When you have signal, ask for new codes again: the set you see last is the one that works."
  };
  const said = $derived(lost ? { what: lost, words: LOST[lost], bad: true } : form?.message ? { what: form.what, words: form.message, bad: true } : form && 'done' in form ? { what: 'change', words: 'Your passphrase is changed. Everywhere else is signed out. You are still signed in here.', bad: false } : null);
</script>

<svelte:head><title>Passphrase and codes · Settings</title></svelte:head>

{#snippet word(what: string)}{#if said?.what === what}<p id="pp-said" class="said" class:bad={said.bad} role={said.bad ? 'alert' : 'status'} tabindex="-1">{said.words}</p>{/if}{/snippet}

<HelpLink />
<LookPage>
  <main class="pp lk-open" data-screen-code="N40" data-state={data.state}>
    {#if form && 'codes' in form && !lost}
      <h1 id="pp-said" tabindex="-1">Your five new codes</h1>
      <p>Your old codes no longer work. Any one of these gets you back in, once each. Write them down now: they won't be shown again.</p>
      <ol class="codes">{#each form.codes as c (c)}<li>{c}</li>{/each}</ol>
      <p><a class="lk-btn wide" href="/settings/passphrase" data-sveltekit-reload>I've saved them</a></p>
    {:else}
      <h1>Pass&shy;phrase and codes</h1>
      {#if data.state !== 'ok'}<PageState state={data.state} what="this page" retry={() => location.reload()} />
      {:else}
        <form method="POST" action="?/change" use:enhance={send}>
          <h2>Change your passphrase</h2>
          <input class="vh" name="username" autocomplete="username" value={data.handle} readonly tabindex="-1" aria-hidden="true" />
          <label>The one you have now <input name="now" type={show ? 'text' : 'password'} autocomplete="current-password" autocapitalize="off" spellcheck="false" required /></label>
          <label>The new one <input name="next" type={show ? 'text' : 'password'} autocomplete="new-password" autocapitalize="off" spellcheck="false" minlength="8" maxlength="200" aria-describedby="pp-how" required /></label>
          <p id="pp-how" class="small">At least 8 characters. A few words together are easy to remember and hard to guess.</p>
          {#if ready}<label class="tick"><input type="checkbox" bind:checked={show} /> Show what I type</label>{/if}
          <button class="lk-btn wide" aria-disabled={!!busy}>{busy === 'change' ? 'Changing…' : 'Change my passphrase'}</button>
          {@render word('change')}
          <p class="small">This signs you out on every other phone and browser. Your codes keep working.</p>
        </form>
        <form method="POST" action="?/codes" use:enhance={send}>
          <h2>Recovery codes</h2>
          <p>{data.left === 0 ? 'You have no codes left.' : data.left === 1 ? 'You have 1 code left.' : `You have ${data.left} codes left.`} New ones replace every code you have.</p>
          <label>Your passphrase <input name="now" type="password" autocomplete="current-password" required /></label>
          <button class="lk-btn ghost wide" aria-disabled={!!busy}>{busy === 'codes' ? 'One moment…' : 'Give me five new codes'}</button>
          {@render word('codes')}
        </form>
        <p><a class="back" href="/recover">I don't know my passphrase: use a code</a></p>
      {/if}
      <p><a class="back" href="/?screen=settings" data-sveltekit-reload>Back to Settings</a></p>
    {/if}
  </main>
</LookPage>

<style>
  .pp { display: flex; flex-direction: column; gap: var(--rel-lg, 28px); }
  form { display: flex; flex-direction: column; gap: 14px; padding-top: 20px; border-top: 1px solid var(--lk-hair); }
  h2, p { margin: 0; overflow-wrap: anywhere; }
  label { display: flex; flex-direction: column; gap: 6px; font-weight: 700; }
  label input:not([type='checkbox']) { width: 100%; box-sizing: border-box; min-height: 52px; padding: 12px; font: inherit; font-weight: 400; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; font-weight: 400; }
  .tick input { width: 22px; height: 22px; accent-color: var(--t-accent); }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .said.bad { font-weight: 700; }
  .said:focus, h1:focus { outline: none; }
  .codes { margin: 0; padding-left: 28px; font: 600 calc(20px * var(--lk-a)) / 1.9 ui-monospace, monospace; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; font-weight: 700; }
  .vh { position: absolute; width: 1px; height: 1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); }
</style>
