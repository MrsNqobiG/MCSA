<!-- GM-26 After a hard moment: an offer, never a duty (F241, Δ154). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<script lang="ts">
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  let { data, form } = $props();
  let busy = $state(false);
  const send = () => { busy = true; return async ({ update }: { update: () => Promise<void> }) => { await update(); busy = false; }; };
</script>

<svelte:head><title>That was heavy · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="heavy" data-screen-code="GM-26" data-asked={data.asked ? 'yes' : 'no'}>
  {#if !data.his}
    <h1>Support for you</h1>
    <p role="status">This page is for a man who walks with others as their grootman. You don't, for now.</p>
    <p><a href="/settings/contact">Write to the team</a></p>
  {:else if data.asked}
    <h1>The team knows.</h1>
    <p role="status">You asked to talk, {FMT_DATE_TIME.format(new Date(data.asked))}. A person reads it and answers you in the app. It is not watched live.</p>
    <a class="lk-btn wide" href="/settings/contact?about=grootman">See it, add to it, or take it back</a>
    <a class="lk-btn wide ghost" href="/grootman/support">Other support for you</a>
  {:else}
    <h1>That was heavy.</h1>
    <p>Want to talk it through? You don't have to. Nobody asks you twice, and "Not now" is not written down.</p>
    {#if form?.message}<p class="err" role="alert">{form.message}</p>{/if}
    <form method="POST" use:enhance={send}><input type="hidden" name="ref" value={data.ref} /><button class="lk-btn wide" disabled={busy}>{busy ? 'One moment…' : 'Talk to the team'}</button></form>
    <a class="lk-btn wide" href="/grootman">Not now</a>
    <p class="small">The team sees your name and that you want to talk. Nothing about the man you walk with. A person answers you in the app. It is not watched live.</p>
    <p class="small">A support line outside MCSA is not set up yet.</p>
  {/if}
  <p>Is it heavy right now? The help is for you too. <a href="/help" data-sveltekit-reload>Open the help options</a></p>
</main>
</LookPage>

<style>
  .heavy { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  .err { font-weight: 700; }
  .small { color: var(--t-muted); font-size: calc(15px * var(--lk-a)); }
</style>
