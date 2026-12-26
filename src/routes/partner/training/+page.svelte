<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
</script>

<!-- N123 When a man is not well (F268). ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ The words: config/partner-agreement.v0.json. Server-only (csr = false). -->
<svelte:head><title>When a man is not well</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="N123">
  <h1>When a man is not well</h1>
  {#if form?.message}<p class="box" role="alert">{form.message}</p>{/if}
  <p class="box">A clinician has not approved these words yet. If they change, you read them again.</p>
  {#each data.cards as c (c.title)}<section><h2>{c.title}</h2>{#each c.lines as l (l)}<p>{l}</p>{/each}</section>{/each}
  <a class="back" href="/help" data-sveltekit-reload>Open the help numbers</a>
  {#if !data.p}<p class="box" role="alert">Your page could not be loaded. Open it again in a moment.</p>
  {:else if data.p.trained}<p class="box" role="status">You have read this.</p>
  {:else}<form method="POST" class="fields"><input type="hidden" name="wording" value={data.wording} /><label class="tick"><input type="checkbox" name="yes" value="yes" required /> I read this, and I know what to do.</label><button>Done</button></form>{/if}
  <a class="back" href="/partner">My partner page</a>
</main>

<style>
  section { display: flex; flex-direction: column; gap: 8px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
  .plain-page .tick { flex-direction: row; align-items: center; gap: 12px; min-height: 48px; } .plain-page .tick input { width: 24px; height: 24px; min-height: 0; flex: none; accent-color: var(--ink); }
</style>
