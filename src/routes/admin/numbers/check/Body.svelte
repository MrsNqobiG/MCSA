<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data, form }: Omit<PageProps, 'params'> = $props();
</script>

<!-- AD-09 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Record a check</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-09">
  <h1>Record a check of {data.line.name}</h1>
  <p>On the card: <b>{data.line.number}</b>. {data.line.what}</p>
  <p>{data.line.how === 'dialled' ? 'Record it only if you called or messaged this line yourself.' : 'Do not dial it to test it. Compare it with the official published source.'}</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if data.may}
    <form method="POST" action="?line={data.line.index}" class="fields">
      <input type="hidden" name="line" value={data.line.index} /><input type="hidden" name="href" value={data.line.href} />
      <label for="at">When (South African time)</label>
      <input id="at" name="at" type="datetime-local" required max={data.now} value={form?.at || data.now} />
      <fieldset>
        <legend>What happened</legend>
        {#each data.results as [id, words] (id)}<label><input type="radio" name="result" value={id} required checked={form?.result === id} /> {words}</label>{/each}
      </fieldset>
      {#if data.line.how === 'official_source'}
        <label for="sourceName">Official source</label>
        <input id="sourceName" name="sourceName" required maxlength="200" value={form?.sourceName ?? ''} />
        <label for="sourceDate">Date of the source</label>
        <input id="sourceDate" name="sourceDate" type="date" required value={form?.sourceDate ?? ''} />
      {/if}
      <label for="note">Note (optional, nothing about any man)</label>
      <textarea id="note" name="note" maxlength="500" rows="3">{form?.note ?? ''}</textarea>
      <button>Save this check</button>
    </form>
  {:else}<p class="box">Recording is switched off until the operator says who may do it.</p>{/if}
  <a class="back" href="/admin/numbers">Back to the numbers</a>
</main>
