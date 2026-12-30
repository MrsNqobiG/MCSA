<!-- F441 (GM-45), the man's side. ⟦COPY-UNREVIEWED⟧ Two ways with the same weight, no reason given or asked, and never a word of blame. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { enhance } from '$lib/enhance';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { dayOf } from '$lib/sa-time';
  import type { SubmitFunction } from './$types';
  let { data, form } = $props();
  const c = $derived(data.choice);
  let busy = $state(false), lost = $state(false);
  const send: SubmitFunction = () => { busy = true; lost = false; return async ({ result, update }) => {
    if (result.type === 'error') lost = true; else await update();
    busy = false; await tick(); document.getElementById('gc-said')?.focus();
  }; };
</script>

<svelte:head><title>Wait, or somebody else · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="page" data-screen-code="GM-45">
  {#if c}
    <h1>{c.handle} can't walk with you right now</h1>
    {#if lost}<p id="gc-said" class="err" role="alert" tabindex="-1">MCSA didn't answer, so we can't say if that was saved. Check your signal, then load this page again.</p>
    {:else if form?.message}<p id="gc-said" class="err" role="alert" tabindex="-1">{form.message}</p>
    {:else if c.waits}<p id="gc-said" class="err" role="status" tabindex="-1">You said you'll wait for him. The team knows.</p>{/if}
    <p>It is not about you. {c.backOn ? `He says he is back on ${dayOf(c.backOn)}.` : "We don't know yet when he is back."} You choose what suits you, and you can choose again later.</p>
    {#if !c.waits}<form method="POST" action="?/wait" use:enhance={send}><button class="lk-btn wide ghost" disabled={busy}>I'll wait for him</button></form>{/if}
    <a class="lk-btn wide ghost" href="/grootman/ask" data-sveltekit-preload-data="off">I'd like somebody else</a>
    <p>If you ask for somebody else, you and {c.handle} stop walking together then. The next page says so before you press.</p>
  {:else}
    <h1>Your grootman</h1>
    {#if data.down}<p role="alert">This didn't load. Check your signal, then open the page again.</p>
    {:else}<p role="status">There is nothing to choose here now. If you walk with a grootman, he is not away.</p>{/if}
  {/if}
  <p>This is not for right now. If you are not safe: <a class="line" href="/help" data-sveltekit-reload>Open the help options</a></p>
  <p><a href="/?screen=bigbro" data-sveltekit-reload>My grootman</a></p>
</main>
</LookPage>

<style>
  .page, form { display: flex; flex-direction: column; gap: 14px; }
  h1 { overflow-wrap: anywhere; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
  p .line { display: flex; }
  .err { font-weight: 700; }
</style>
