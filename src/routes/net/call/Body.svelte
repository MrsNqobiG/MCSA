<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
</script>

<!-- N17, HP-17 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ -->
<svelte:head><title>Call my net</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code={form?.to ? 'HP-17' : 'N17'}>
  <h1>{form?.to ? 'Sent to your Net' : 'Call my net'}</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  <PlainNumbersBlock heading="In danger, or can't wait? Call." showCopy={false} />
  {#if form?.to}
    <p role="status">Sent to {form.to === 1 ? 'one man' : `${form.to} men`}. They see it when they next open MCSA. We can't tell you if someone has read it.</p>
    <a class="back" href="/help">Talk to someone now</a>
  {:else if data.signedIn && data.open && data.members}
    <form method="POST" action="?/call" class="fields">
      <input type="hidden" name="ref" value={data.ref} />
      <label for="line">Add a line (optional)</label>
      <textarea id="line" name="line" rows="3" maxlength={data.max}>{form?.line ?? ''}</textarea>
      <p>They see: <q>{data.handle} asked for support</q>, your line if you write one, and how to respond. Nothing about your check-ins, your posts or a request for help.</p>
      <button>Call my net</button>
    </form>
  {:else if !data.signedIn}<a class="back" href="/signin">Sign in to call your Net</a>
  {:else if !data.open}<p class="box">Your Net is not open yet. The numbers on this page work now.</p>
  {:else}<p>Nobody is in your Net yet.</p><a class="back" href="/net/invite">Invite someone first</a>{/if}
  {#if data.ask && !form}
    <section class="fields" aria-labelledby="dh"><h2 id="dh">Last time you called your Net: did that help?</h2>
      <form method="POST" action="?/helped"><input type="hidden" name="id" value={data.ask} />
        <button class="ghost" name="how" value="yes">Yes</button> <button class="ghost" name="how" value="a_bit">A bit</button> <button class="ghost" name="how" value="not_really">Not really</button> <button class="ghost" name="how" value="skipped">Skip</button></form>
    </section>
  {/if}
  {#if form?.thanks}<p role="status">Thank you.</p>{/if}
  <a class="back" href="/net">My Net</a>
</main>
