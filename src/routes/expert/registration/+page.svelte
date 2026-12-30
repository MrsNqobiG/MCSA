<!-- PR-05 Registration re-check (F253). ⟦COPY-UNREVIEWED⟧ What follows a check that finds a change is not decided, so the page says a person will speak to him. -->
<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
  const c = $derived(data.c), day = (at: string) => FMT_DAY.format(new Date(at));
  const FOUND = { same: 'Your registration was the same as before.', changed: 'Something on the register had changed.', missing: 'Your registration was not on the register that day.' };
</script>

<svelte:head><title>Your registration check</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-05">
  <h1>Your registration check</h1>
  {#if form?.message}<p class="box" role={'saved' in form ? 'status' : 'alert'}>{form.message}</p>{/if}
  <p>An admin looks your registration up on the register every {data.months} months. You don't have to do anything for it.</p>
  {#if data.down || !c}<p role="alert">Your check could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if c.due}<p role="status"><strong>Your next check is due now.</strong> An admin does it. You can carry on working.</p>{:else if c.next}<p role="status"><strong>Your next check is due on {day(c.next)}.</strong></p>{/if}
    <h2>The last check</h2>
    {#if c.on}<p>{day(c.on)}. {c.result ? FOUND[c.result] : 'A person checked your papers when you joined.'}</p>{#if c.note}<p>What the admin wrote: {c.note}</p>{/if}
      {#if c.result && c.result !== 'same'}<p>Nothing changes by itself. If you think this is wrong, or it has been put right, write to the team.</p>{/if}
    {:else}<p>There is no check written down yet.</p>{/if}
  {/if}
  <h2>Send a newer paper</h2>
  <p>For example your new yearly card. It is added to your file; the papers you were checked on stay as they are. An admin then looks your registration up again.</p>
  {#if c?.paper}<p data-paper>You sent one on {day(c.paper.on)}. {c.paper.waits ? 'Nobody has looked at it yet.' : 'An admin has looked at it.'} A newer one takes its place.</p>{/if}
  <form method="POST" enctype="multipart/form-data" class="fields">
    <label>PDF, JPG or PNG, at most 5 MB<input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png" /></label>
    <button>Send this paper</button>
  </form>
  <h2>Has something changed?</h2>
  <p>A new number, a new name, or a register you moved to: tell the team, so the next check looks in the right place. Don't write your registration number there. An admin asks for it if it is needed.</p>
  <p><a href="/settings/contact" data-sveltekit-reload>Write to the team</a></p>
  <p><a href="/expert" data-sveltekit-reload>Back to the expert view</a></p>
</main>
