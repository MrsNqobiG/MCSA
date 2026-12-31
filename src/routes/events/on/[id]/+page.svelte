<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import type { SubmitFunction } from '$app/forms';
  import { enhance } from '$lib/enhance';
  import { noAnswer } from '$lib/jobs';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
  let old = $state(false), waiting = $state<Waiting>();
  /** F500 (BM-19): the hall often has no signal. The code he typed waits on his phone and counts when it gets out. */
  const send = (what: string, name: 'here' | 'coming'): SubmitFunction => async ({ formData, action }) => {
    const job = `${name}:${data.e?.id}`; old = true; await waiting?.fresh(job);
    return async ({ result, update }) => {
      if (noAnswer(result) && await waiting?.keep(what, job, action, formData)) return;
      old = false; await update();
    };
  };
  const e = $derived(data.e);
</script>

<!-- N12 One event (F173). ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>{e?.title ?? 'Event'}</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N12" data-state={data.state}>
  {#if !e}
    <h1>Event</h1><p class="box" role="alert">This event could not be loaded. Open this page again in a moment.</p>
  {:else}
    <h1>{e.title}</h1>
    {#if form && 'message' in form && form.message && !old}<p class="box" role="alert">{form.message}</p>{/if}
    {#if form && 'here' in form && !old}<p class="box" role="status">You're checked in.{#if form.earned} +{form.earned.points} Man Power for {form.earned.did}.{/if}</p>{/if}
    {#if data.saved && !form}<p class="box" role="status">{e.coming ? "Saved. You're coming." : 'Saved. You are not on the list.'}</p>{/if}
    {#if data.signedIn}<Waiting bind:this={waiting} href="/events/on/{e.id}" />{/if}
    {#if e.off}<p class="box"><b>Called off.</b> {e.off}</p>{:else if data.over}<p class="box">This event is over.</p>{/if}
    <p class="about">{e.about}</p>
    <dl><dt>When</dt><dd>{WHEN.format(new Date(e.from))} to {WHEN.format(new Date(e.to))}</dd><dt>Where</dt><dd>{e.place ? `${e.place}, ${e.province}` : 'Online'}</dd><dt>Who runs it</dt><dd>{#if e.partner?.id}<a href="/partners/{e.partner.id}">{e.host}</a>{:else}{e.host}{/if}{#if e.partner}. Not a health professional.{/if}</dd></dl>
    {#if !e.off && !data.over}
      {#if data.signedIn && e.checkIn === 'open'}
        {#if e.came}<p>✓ You're checked in.</p>{:else}
          <form method="POST" action="?/here" use:enhance={send(`the code for ${e.title}`, 'here')} class="fields"><label>The code the host shows<input name="code" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" /></label><button>Check in</button></form>{/if}
      {:else if data.signedIn}
        <form method="POST" action="?/coming" use:enhance={send(e.coming ? `that you are not coming to ${e.title}` : `that you are coming to ${e.title}`, 'coming')} class="fields"><button name="coming" value={e.coming ? 'no' : 'yes'}>{e.coming ? "I'm not coming any more" : "I'm coming"}</button></form>
        <p>Only you see that you're coming. The people who run it see how many men, never who. On the day, the host shows a code from 15 minutes after the start: type it here to check in. Your name is taken off the list a week after the event.</p>
      {:else}<p><a href="/signin">Sign in</a> to say you're coming.</p>{/if}
      <a class="back" href="/events/on/{e.id}/calendar" download>Add to my calendar</a>
      <p>Your calendar will show the event's name.</p>
      {#if e.talk?.questions && data.ahead}<a class="back" href="/events/on/{e.id}/ask">Send a question ahead</a>{/if}
      {#if e.tickets && !e.place}
        <h2>Before you join</h2>
        <!-- F264: what joining gives away. ⟦COPY-UNREVIEWED⟧ ⟦LEGAL-UNSIGNED⟧ for the lines on recording. -->
        <ul class="join">
          <li>It opens another website, not MCSA. That website can see your phone's internet address.</li>
          <li>Don't use your real name there. Keep your camera and microphone off.</li>
          <li>{#if !e.talk}We were not told if it is recorded. Take it that it can be.{:else if e.talk.recorded}<b>This talk may be recorded.</b> Only the professional may be recorded, never the men.{:else}The professional has said no to recording it. We can't stop another man recording his own screen.{/if}</li>
          {#if e.talk}<li>{e.talk.questions ? 'You may ask questions. A moderator reads each one first.' : 'There are no questions in this talk.'}</li>
          <li>If you can't hear it: {e.talk.wordsPlan}</li>{/if}
        </ul>{/if}
      {#if e.tickets}<a class="back" href={e.tickets} rel="noopener noreferrer">{e.kind === 'Talk' ? 'Where to join' : 'Tickets'} (opens another website)</a>{/if}
      {#if e.place}<a class="back" href="https://www.google.com/maps/search/?api=1&query={encodeURIComponent(`${e.place}, ${e.province}`)}" rel="noopener noreferrer">Directions (opens Google Maps)</a>{/if}
      {#if e.place}<h2>Before you go</h2><p>Tell someone where you are going. You can leave at any time, and you owe nobody a reason.</p>{/if}
    {/if}
  {/if}
  <a class="back" href="/events">All events</a>
</main>

<style>
  .join { margin: 0; padding-left: 20px; display: grid; gap: 8px; overflow-wrap: anywhere; }
  .about { white-space: pre-line; overflow-wrap: anywhere; }
  dl { margin: 0; display: grid; gap: 4px; }
  dt { font-weight: 700; }
  dd { margin: 0 0 8px; overflow-wrap: anywhere; }
</style>
