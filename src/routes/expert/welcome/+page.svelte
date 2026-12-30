<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
</script>

<!-- N107 Professional welcome (F176). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Welcome to the team</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N107">
  <h1>Welcome to the team</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.saved && !form}<p class="box" role="status">{data.now ? `Saved. Men see it within a minute, until your ${data.days} days are over.` : 'Saved. It is off within a minute.'}</p>{/if}
  <p>A person checked your file. Men can find you in the list and ask for a session.</p>
  {#if data.down}<p class="box" role="alert">Your choice could not be loaded. Open this page again in a moment.</p>
  {:else}
    <form method="POST" class="fields">
      <fieldset><legend>Show men that you are new?</legend>
        <p>They see "New here" beside your name for {data.days} days, counted from your first yes. You can change this any time.</p>
        <label class="tick"><input type="radio" name="announce" value="yes" required checked={data.now === true} /> Yes, show it</label>
        <label class="tick"><input type="radio" name="announce" value="no" checked={data.now === false} /> No</label></fieldset>
      <button>Save</button>
    </form>
  {/if}
  <a class="back" href="/expert/profile">Set up your profile</a>
  <a class="back" href="/expert">Back to your page</a>
</main>

<style>
  fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
  legend { font-weight: 700; padding: 0; }
  .plain-page .tick { flex-direction: row; align-items: center; min-height: 48px; }
  .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
