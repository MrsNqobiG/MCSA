<!-- PR-05 Registration re-check (F253). ⟦COPY-UNREVIEWED⟧ What follows a check that finds a change is not decided, so the page says a person will speak to him. -->
<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
  const c = $derived(data.c), day = (at: string) => FMT_DAY.format(new Date(at));
  const FOUND = { same: 'Your registration was the same as before.', changed: 'Something on the register had changed.', missing: 'Your registration was not on the register that day.' };
</script>

<svelte:head><title>Your registration check</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-05">
  <h1>Your registration check</h1>
  <p>An admin looks your registration up on the register every {data.months} months. You don't have to do anything for it.</p>
  {#if data.down || !c}<p role="alert">Your check could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if c.due}<p role="status"><strong>Your next check is due now.</strong> An admin does it. You can carry on working.</p>{:else if c.next}<p role="status"><strong>Your next check is due on {day(c.next)}.</strong></p>{/if}
    <h2>The last check</h2>
    {#if c.on}<p>{day(c.on)}. {c.result ? FOUND[c.result] : 'A person checked your papers when you joined.'}</p>{#if c.note}<p>What the admin wrote: {c.note}</p>{/if}
      {#if c.result && c.result !== 'same'}<p>Nothing changes by itself. If you think this is wrong, or it has been put right, write to the team.</p>{/if}
    {:else}<p>There is no check written down yet.</p>{/if}
  {/if}
  <h2>Has something changed?</h2>
  <p>A new number, a new name, or a register you moved to: tell the team, so the next check looks in the right place. Don't write your registration number there. An admin asks for it if it is needed.</p>
  <p><a href="/settings/contact" data-sveltekit-reload>Write to the team</a></p>
  <p><a href="/expert" data-sveltekit-reload>Back to the expert view</a></p>
</main>
