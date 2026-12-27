<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  const c = $derived(data.care), when = (at: string) => WHEN.format(new Date(at));
  const HOW: Record<string, string> = { fine: "I'm fine", heavy: 'That was heavy' };
</script>

<!-- N58 Shift wellbeing (L974). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ the number. Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>How it is for you</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N58" data-resting={c?.restUntil ? 'yes' : 'no'}>
  <h1>{c?.restUntil ? 'You are on a break' : 'How it is for you'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.said}<p class="box" role="status">Thank you for saying.</p>{:else if data.cleared}<p class="box" role="status">Your answers are gone.</p>{/if}
  {#if !c}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else}
    {#if c.recent}
      <p>Posts you read in the review queue this shift: <b>{c.read}</b>. Hard posts add up. Only you see this number, and nobody is compared.</p>
    {:else}<p>You had no shift in the last day.</p>{/if}

    {#if c.on}
      <h2>A break</h2>
      {#if c.restUntil}
        <p><b>Take ten. The queue holds.</b> Your break is until {when(c.restUntil)}. A colleague on shift has the review queue. If nobody else is on, it stays open to you, so no man waits.</p>
        <form method="POST" action="?/back"><button>I'm back</button></form>
      {:else}
        {#if c.offered}<p class="box" role="status"><b>You have read a lot of hard posts. Please take ten.</b> The queue holds.</p>{/if}
        <p>Ten minutes, whenever you need it. Nobody is told.</p>
        <form method="POST" action="?/rest"><button>Take ten</button></form>
        <p>{c.limitSet ? 'MCSA offers you a break after a set number of posts. That number is a stand-in: a clinician still sets it.' : 'No number is set yet for when MCSA offers you a break. Take one when you need it.'}</p>
      {/if}
    {/if}

    {#if c.recent}
      <h2>How are you after that?</h2>
      <p>Only if you want to. Only you can read it here, and nobody ranks it.</p>
      <form method="POST" action="?/say" class="fields">
        <fieldset><legend class="sr">How are you?</legend>
          <label class="tick"><input type="radio" name="how" value="fine" required /> I'm fine</label>
          <label class="tick"><input type="radio" name="how" value="heavy" /> That was heavy</label>
          <label class="tick"><input type="radio" name="how" value="rather_not" /> I'd rather not say (nothing is kept)</label>
        </fieldset>
        <button>Save</button>
      </form>
    {/if}
    {#if c.answers.length}
      <h2>What you said before</h2>
      <ul class="plain">{#each c.answers as a (a.at)}<li>{when(a.at)}: {HOW[a.how] ?? a.how}</li>{/each}</ul>
      <form method="POST" action="?/clear"><button class="ghost">Clear my answers</button></form>
    {/if}

    <h2>Support, if you want it</h2>
    {#if c.support}<p><b>That can stay with a man. You don't have to carry it alone.</b></p>{/if}
    <a class="back" href="/help" data-sveltekit-reload>The help page. It is for you too</a>
    <a class="back" href="/moderate/huddle">Talk to the other moderators</a>
    <p>A support line outside MCSA, only for people who serve, is not set up yet. Time with a supervisor is not set up for moderators yet either.</p>
  {/if}
  <a class="back" href="/staff/shift">Your shift</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; }
  .tick input { width: 24px; height: 24px; min-height: 0; flex: none; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
