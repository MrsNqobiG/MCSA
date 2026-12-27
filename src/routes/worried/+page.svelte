<!-- MJ-14, MS-16, GM-23 "I'm worried about him", then MS-17 / GM-24 once sent. Care, never a report: it goes to the on-call
     professionals (src/lib/server/worried.ts), never to the moderators' queue. Plain crisis page: help link first, numbers
     before anything else and still there after every answer, the phone's own fonts. Works without scripts.
     It opens with no signal, but keeps nothing on the phone: his words about another man are not stored there. -->
<script lang="ts">
  import '$lib/plain-page.css';
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { SubmitFunction } from '@sveltejs/kit';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import copy from '../../../config/worried-page.v0.json';

  const WAIT_MS = 15_000;
  let { form } = $props();
  const from = $derived((['message', 'grootman'] as const).find((f) => f === page.url.searchParams.get('from')) ?? 'brother');
  const view = $derived(form?.sent ? copy.sent[from] : copy.send[from]);
  const ref = crypto.randomUUID(); // the same send, sent again, counts once
  // bound, so what he typed before the script arrived on a slow phone is kept, not wiped
  // svelte-ignore state_referenced_locally
  let handle = $state(form?.handle ?? page.url.searchParams.get('handle') ?? ''), note = $state(form?.note ?? '');
  let busy = $state(false), lost = $state('');

  const send: SubmitFunction = ({ controller }) => {
    busy = true; lost = '';
    const late = setTimeout(() => { controller.abort(); busy = false; lost = copy.refused.unknown; }, WAIT_MS);
    return async ({ result, update }) => {
      clearTimeout(late);
      busy = false;
      if (result.type === 'error') { lost = result.status ? copy.refused.failed : copy.refused.noSignal; return; }
      await update({ reset: false });
      if (result.type === 'success') document.querySelector('h1')?.focus();
    };
  };
</script>

<svelte:head><title>Worried about him · Men's Conference SA</title><meta name="description" content="Worried about a brother? Where to find the help numbers if he might be in danger right now." /></svelte:head>

<HelpLink />
<main class="plain-page" data-plain="" data-screen-code={view.code}>
  <h1 tabindex="-1">{view.title}</h1>
  {#if form?.sent}
    <p role="status">{form.onDuty ? copy.onDuty : copy.nobodyOnDuty}</p>
    <p>{copy.after}</p>
  {:else}
    <p>{view.lead}</p>
    <a class="back" href="#tell">Go to the message</a>
  {/if}
  <a class="back danger" href="/help/someone-else">{copy.danger}</a>
  {#if from === 'grootman'}<a class="back" href="/grootman/handoff" data-sveltekit-reload>What to do if he is in danger</a>{/if}
  <PlainNumbersBlock heading={copy.numbers} />

  <div id="tell"></div>
  {#if form?.sent}
    {#if from === 'grootman'}<p>{copy.lookAfterYourself}</p><a class="back" href="/grootman/handoff/after" data-sveltekit-reload>Something for you</a>{/if}
  {:else}
    {#if lost || form?.message}<p class="box" role="alert">{lost || form?.message}</p>{/if}
    <form method="POST" action="?/send{from === 'brother' ? '' : `&from=${from}`}#tell" class="fields" use:enhance={send}>
      <input type="hidden" name="ref" value={ref} />
      <label>His name in MCSA<input name="handle" required maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" bind:value={handle} /></label>
      <label>What worries you? (you can leave this empty)<textarea name="note" rows="4" maxlength="1000" bind:value={note}></textarea></label>
      <p>Only an on-call professional can read it. We never tell him who sent it.</p>
      <button disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
    </form>
    <a class="back" href="/signin">Not signed in? Sign in first</a>
  {/if}
  <a class="back" href="/">Back to MCSA</a>
</main>

<style>
  h1:focus { outline: none; }
  .danger { border: 2px solid var(--ink); border-radius: 12px; padding: 0 14px; }
</style>
