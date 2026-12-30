<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  // L351 — N73. Staff surface: plain words. No entry's content is ever shown here, only counts and times.
  let { data, form } = $props();
  const FMT = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'medium' });
  const when = (iso: string) => FMT.format(new Date(iso));
</script>

<svelte:head><title>Check the audit chain</title></svelte:head>

<HelpLink />
<PlainForms />

<main class="native">
  <h1>Check the audit chain</h1>
  <p class="lead">Every staff action and every read of a man's record is written to the audit log, each entry chained to the one before it. This check walks the whole chain.</p>
  <p class="note" role="note">Intact means nothing written was changed. It does not mean nothing is missing. An entry that was never written cannot be found by any check.</p>

  <form method="POST" action="?/check">
    <button class="primary">Check the chain</button>
  </form>

  {#if form?.result}
    {#if form.result.state === 'intact'}
      <p class="ok result" role="status">Intact. {form.result.rowsChecked} entries checked, {when(form.result.checkedAt)}.</p>
    {:else}
      <p class="err result" role="alert">Broken at entry {form.result.brokenAt}. {form.result.rowsChecked} entries checked, {when(form.result.checkedAt)}. The monitor opens an incident and an evidence pack for a person; do not change anything in the log.</p>
    {/if}
  {:else if data.last}
    <p class="last">Last recorded check {when(data.last.at)}: {data.last.intact ? 'intact' : 'broken'}, {data.last.rows} entries.</p>
  {:else}
    <p class="last">Not checked yet.</p>
  {/if}
</main>

<style>
  .result, .last { margin: 16px 0; }
  .note { margin: 12px 0; }
</style>
