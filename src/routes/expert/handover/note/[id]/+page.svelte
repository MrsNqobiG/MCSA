<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const kept = $derived((form as { words?: string } | null)?.words ?? '');
</script>

<!-- PR-46 (F357) A handover note. ⟦CLINICIAN-UNSIGNED⟧ (what to write) ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Handover note</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="PR-46">
  <h1>Handover note</h1>
  {#if form && 'message' in form}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'ok' in form}<p class="box" role="status">Sent to {data.man}. He reads it first and decides if {data.colleague} gets it.</p>
  {:else}
    {#if data.down}<p class="box" role="alert">This page could not be loaded. {kept ? 'Your words are below.' : 'Open it again in a moment.'}</p>
    {:else}<p>About {data.man}, for {data.colleague}.</p>{/if}
    {#if data.state === 'written'}<p>You sent him this note. It is his to pass on, and it can't be changed.</p>
    {:else if data.state === 'passed'}<p>He passed your note on.</p>
    {:else if data.state === 'no_yes'}<p>He hasn't said yes to notes, so nothing can be written here. He can say yes under his bookings.</p>{/if}
    {#if data.down ? kept : data.state === 'none'}
      <form method="POST" class="fields">
        <label for="words">Your note</label>
        <p id="hint">{data.hint}</p>
        <textarea id="words" name="words" rows="8" maxlength={data.most} required aria-describedby="hint">{kept}</textarea>
        <p>He reads it first. Your colleague gets it only if he passes it on. You can't change it once it is sent.</p>
        <button>Send it to him</button>
      </form>
    {:else if kept}<label class="fields">What you wrote. It is not kept here when you leave.<textarea rows="8" readonly>{kept}</textarea></label>{/if}
  {/if}
  <a class="back" href="/expert/handover">Back to handing over</a>
</main>
