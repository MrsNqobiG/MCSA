<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- MD-02 Optional staff consents, X-36 Role consents (F223). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Your choices</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="MD-02">
  <h1>Your choices</h1>
  {#if data.first && !form?.message}<p class="box" role="status">Written down: you have read what is kept about you. Next, what is up to you.</p>{/if}
  <p>Saying no changes nothing about your work. Nobody is shown that you said no. You can change this at any time.</p>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{:else if data.saved && data.choices}<p class="box" role="status">Saved.</p>{/if}
  {#if data.choices}
    <form method="POST" action="/staff/choices{data.first ? '?new' : ''}">
      {#each data.choices as c (c.id)}
        <input type="hidden" name="words_{c.id}" value={c.wording} />
        <label class="tick"><input type="checkbox" name={c.id} value="yes" checked={c.yes} aria-describedby="w-{c.id}" /> {c.title}</label>
        <p id="w-{c.id}">{c.words}</p>
        {#if c.at}<p>You said {c.yes ? 'yes' : 'no'} on <time datetime={c.at}>{WHEN.format(new Date(c.at))}</time>.</p>{/if}
        {#if c.id === 'flexes' && c.yes}<p><a class="back" href="/staff/flexes">Your team's board</a></p>{/if}
      {/each}
      <button>{data.first ? 'Save and go on' : 'Save'}</button>
    </form>
  {:else}<p class="box" role="alert">Your choices could not be loaded. Open this page again in a moment.</p>{/if}
  <a class="back" href="/staff/comfort">Make it work for you</a>
  <a class="back" href="/staff/notice">What is written down about you</a>
  <a class="back" href={data.desk}>Back to your desk</a>
</main>

<style>
  form { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
  .tick { display: flex; align-items: center; gap: 12px; min-height: 48px; font-weight: 700; }
  .tick input { width: 24px; height: 24px; min-height: 0; flex: none; }
</style>
