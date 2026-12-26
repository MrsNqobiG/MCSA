<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data, form } = $props();
</script>

<!-- CP-03 How partners work here (F268). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ The words: config/partner-agreement.v0.json. Server-only (csr = false). -->
<svelte:head><title>How partners work here</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="CP-03">
  <h1>How partners work here</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  <p class="box">A lawyer has not approved these words yet. If they change, you sign again.</p>
  {#each data.cards as c (c.title)}<section><h2>{c.title}</h2>{#each c.lines as l (l)}<p>{l}</p>{/each}</section>{/each}
  
  {#if !data.p}<p class="box" role="alert">Your page could not be loaded. Open it again in a moment.</p>
  {:else if data.p.agreed}<p class="box" role="status">You signed this{data.p.agreedAt ? ` on ${FMT_DAY.format(new Date(data.p.agreedAt))}` : ''}.</p>
  {:else}<form method="POST" class="fields"><input type="hidden" name="wording" value={data.wording} /><label class="tick"><input type="checkbox" name="yes" value="yes" required /> I read this and I keep to it.</label><button>Sign</button></form>{/if}
  <a class="back" href="/partner">My partner page</a>
</main>

<style>
  section { display: flex; flex-direction: column; gap: 8px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; } .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
