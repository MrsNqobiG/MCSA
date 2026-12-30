<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  let { data, form } = $props();
  const KIND: Record<string, string> = { certificate: 'Professional certificate', id_document: 'ID document', proof_of_practice: 'Proof of practice', renewal: 'Newer paper' };
</script>

<!-- N49 (F346). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Names to check</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page">
  <h1>Names to check</h1>
  {#if form?.message}<p class="box" role={'saved' in form ? 'status' : 'alert'}>{form.message}</p>{/if}
  <p>These professionals want men to see their real name, council and registration number. Compare the name with their papers. Each paper you open is logged.</p>
  {#if data.down}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if !data.items.length}<p>No name waits for a check.</p>{/if}
  {#each data.items as i (i.id)}
    <section data-name-of={i.handle}>
      <h2>{i.name}</h2>
      <p>{i.handle} · {i.profession} · {i.council}</p>
      <ul>{#each i.docs as d (d.id)}<li><a href={`/api/verify/credentials/${d.id}`} target="_blank" rel="noopener noreferrer">{KIND[d.kind]}</a></li>{:else}<li>No papers are on file.</li>{/each}</ul>
      <form method="POST" class="fields">
        <input type="hidden" name="id" value={i.id} /><input type="hidden" name="seen" value={i.seen} />
        <button name="answer" value="yes">It matches: show it to men</button>
        <label>If not: what does not match? The professional reads it.<input name="toHim" maxlength="300" /></label>
        <button name="answer" value="no" class="ghost">Send it back</button>
      </form>
    </section>
  {/each}
  {#if data.more}<p>{data.more === 1 ? 'One more waits' : `${data.more} more wait`} after these and show here as you answer.</p>{/if}
  <a class="back" href="/verify">Back to professionals who wait for a check</a>
</main>

<style>
  section { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--line); padding-top: 14px; }
  ul { list-style: none; padding: 0; margin: 0; }
  li a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
