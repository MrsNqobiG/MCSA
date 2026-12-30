<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import PlainForms from '$lib/PlainForms.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';
  import { STATE } from '$lib/partner-says';
  let { data, form } = $props();
  const LINK = { open: 'Not used yet', used: 'Used', wrong_person: 'The person who opened it said it was not for them', taken_back: 'Closed', over: 'Ran out' };
</script>

<!-- CP-01, CP-02 Community partners (F268). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Community partners</title></svelte:head>
<HelpLink />
<PlainForms />
<main class="plain-page" data-screen-code="CP-01">
  <h1>Community partners</h1>
  <p>Faith leaders, walking groups, coaches. Never health professionals, never on the way to help for a man in danger, and never paid for.</p>
  {#if form && 'message' in form && form.message}<p class="box" role="alert">{form.message}</p>{/if}
  {#if form && 'link' in form && form.link}<section class="box" role="status"><p><b>The link is ready. You see it only now.</b> Copy it and send it to the partner yourself.</p><p class="link" data-link>{form.link}</p></section>
  {:else if data.back && !form}<p class="box" role="status">The link is closed. Nobody can use it.</p>{/if}
  {#if !data.all}<p class="box" role="alert">The partners could not be loaded. Open this page again in a moment.</p>
  {:else}
    {#if data.all.partners.length}<ul class="rows">{#each data.all.partners as p (p.id)}<li data-partner={p.status}><a class="back" href="/admin/partners/{p.id}">{p.name}</a><span>{p.status === 'waiting' ? 'Waits for your check' : STATE[p.status]}.{p.hasSignIn ? '' : ' Typed in by the team.'}</span></li>{/each}</ul>
    {:else}<p>No partner yet.</p>{/if}
  {/if}
  <h2>Ask a partner to join</h2>
  <form method="POST" action="?/link" class="fields"><p>Talk to the partner first. The link works once, for {data.days} days. It lists nobody: you check every partner before men see it.</p>
    <label>Name men will see<input name="name" required maxlength={data.most.name} value={form && 'name' in form ? form.name : ''} /></label><button>Make a link</button></form>
  <h2>Or type one in</h2>
  <form method="POST" action="?/type" class="fields"><p>For a partner who does not want an account here.</p><label>Name of the partner you type in<input name="name" required maxlength={data.most.name} /></label><button class="ghost">Type one in</button></form>
  {#if data.all?.links.length}<h2>Links made</h2>
    <ul class="rows">{#each data.all.links as i (i.id)}<li data-link-state={i.state}><b>{i.name}</b><span>{LINK[i.state]}.{i.state === 'open' ? ` It runs out ${FMT_DATE_TIME.format(new Date(i.until))}.` : ''}</span>
      {#if i.state === 'open'}<form method="POST" action="?/back"><input type="hidden" name="id" value={i.id} /><button class="ghost" aria-label="Close this link: {i.name}">Close this link</button></form>{/if}</li>{/each}</ul>{/if}
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  .plain-page .rows { gap: 0; } .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 10px 0; gap: 6px; }
  section { display: flex; flex-direction: column; gap: 8px; } .link { overflow-wrap: anywhere; user-select: all; }
  input:not([type='hidden']) { width: 100%; box-sizing: border-box; }
</style>
